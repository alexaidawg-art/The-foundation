"""Experiment 1: Confidence-Gated Fast/Slow Routing on a Grid Navigation Task.

Compares:
  - always_fast: learned local 3x3 heuristic lookup table / cached prior (cost = 1)
  - always_slow: exact BFS shortest-path planner (cost = 10)
  - confidence_gated: routes to BFS when smoothed confidence * familiarity < threshold
  - random_route: routes to BFS randomly at exact empirical rate of confidence_gated
"""

from __future__ import annotations

from collections import Counter, deque
from dataclasses import dataclass
from typing import Dict, List, Sequence, Set, Tuple

from .stats_utils import make_rng, paired_diff_ci95, summarize_with_ci95

GRID_SIZE = 8
FAST_COST = 1.0
SLOW_COST = 10.0

ACTIONS: Tuple[Tuple[str, int, int], ...] = (
    ("U", -1, 0),
    ("D", 1, 0),
    ("L", 0, -1),
    ("R", 0, 1),
)
ACTION_NAMES: Tuple[str, ...] = ("U", "D", "L", "R")


@dataclass(frozen=True)
class NavInstance:
    """Single deterministic grid navigation decision problem."""

    walls: frozenset
    start: Tuple[int, int]
    goal: Tuple[int, int]
    is_ood: bool


def _in_bounds(r: int, c: int, size: int = GRID_SIZE) -> bool:
    return 0 <= r < size and 0 <= c < size


def bfs_distances(
    walls: frozenset,
    goal: Tuple[int, int],
    size: int = GRID_SIZE,
) -> Dict[Tuple[int, int], int]:
    """Compute exact shortest-path distances from every reachable cell to goal."""
    dist: Dict[Tuple[int, int], int] = {goal: 0}
    queue: deque = deque([goal])
    while queue:
        r, c = queue.popleft()
        d = dist[(r, c)]
        for _, dr, dc in ACTIONS:
            nr, nc = r + dr, c + dc
            if _in_bounds(nr, nc, size) and (nr, nc) not in walls and (nr, nc) not in dist:
                dist[(nr, nc)] = d + 1
                queue.append((nr, nc))
    return dist


def bfs_optimal_actions(
    walls: frozenset,
    pos: Tuple[int, int],
    goal: Tuple[int, int],
    size: int = GRID_SIZE,
) -> Set[str]:
    """Return the set of all shortest-path optimal first actions from pos to goal."""
    if pos == goal:
        return set(ACTION_NAMES)
    dist = bfs_distances(walls, goal, size)
    if pos not in dist:
        return set()
    cur_d = dist[pos]
    optimal: Set[str] = set()
    r, c = pos
    for name, dr, dc in ACTIONS:
        nr, nc = r + dr, c + dc
        if (nr, nc) in dist and dist[(nr, nc)] == cur_d - 1:
            optimal.add(name)
    return optimal


def _sign(val: int) -> int:
    if val < 0:
        return -1
    if val > 0:
        return 1
    return 0


def extract_local_key(
    walls: frozenset,
    pos: Tuple[int, int],
    goal: Tuple[int, int],
    size: int = GRID_SIZE,
) -> Tuple:
    """Extract a local 3x3 obstacle patch plus quantized goal direction."""
    r, c = pos
    patch = []
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr == 0 and dc == 0:
                continue
            nr, nc = r + dr, c + dc
            blocked = (not _in_bounds(nr, nc, size)) or ((nr, nc) in walls)
            patch.append(1 if blocked else 0)
    goal_dir = (_sign(goal[0] - r), _sign(goal[1] - c))
    return (tuple(patch), goal_dir)


def _greedy_fallback(
    walls: frozenset,
    pos: Tuple[int, int],
    goal: Tuple[int, int],
    size: int = GRID_SIZE,
) -> str:
    """Fallback Manhattan-distance greedy action when a state key is unseen."""
    r, c = pos
    best_action = "R"
    best_score = 10**9
    for name, dr, dc in ACTIONS:
        nr, nc = r + dr, c + dc
        if not _in_bounds(nr, nc, size) or (nr, nc) in walls:
            continue
        score = abs(goal[0] - nr) + abs(goal[1] - nc)
        if score < best_score:
            best_score = score
            best_action = name
    return best_action


def sample_in_dist_instance(rng, size: int = GRID_SIZE) -> NavInstance:
    """Sample a solvable sparse random obstacle grid (in-distribution)."""
    for _ in range(200):
        walls = set()
        for r in range(size):
            for c in range(size):
                if rng.random() < 0.14:
                    walls.add((r, c))
        start = (rng.randrange(size), rng.randrange(size))
        goal = (rng.randrange(size), rng.randrange(size))
        if start == goal or start in walls or goal in walls:
            continue
        fw = frozenset(walls)
        dist = bfs_distances(fw, goal, size)
        if start in dist and dist[start] >= 3:
            return NavInstance(walls=fw, start=start, goal=goal, is_ood=False)
    raise RuntimeError("Failed to generate solvable in-distribution instance")


def sample_ood_instance(rng, size: int = GRID_SIZE) -> NavInstance:
    """Sample a shifted barrier/trap layout (out-of-distribution novelty)."""
    for _ in range(200):
        walls = set()
        vertical = rng.random() < 0.5
        if vertical:
            wall_c = rng.randrange(2, size - 2)
            gap_r = 0 if rng.random() < 0.5 else size - 1
            for r in range(size):
                if r != gap_r:
                    walls.add((r, wall_c))
            lip_r = size // 2 + rng.choice([-1, 0, 1])
            side = -1 if rng.random() < 0.5 else 1
            for step in (1, 2):
                lc = wall_c + side * step
                if 0 <= lc < size:
                    walls.add((lip_r, lc))
            for r in range(size):
                for c in range(size):
                    if rng.random() < 0.08:
                        walls.add((r, c))
            left_side = side < 0
            start_c = rng.randrange(0, wall_c) if left_side else rng.randrange(wall_c + 1, size)
            goal_c = rng.randrange(wall_c + 1, size) if left_side else rng.randrange(0, wall_c)
            start = (lip_r - 1 if gap_r == size - 1 else lip_r + 1, start_c)
            goal = (rng.randrange(size), goal_c)
        else:
            wall_r = rng.randrange(2, size - 2)
            gap_c = 0 if rng.random() < 0.5 else size - 1
            for c in range(size):
                if c != gap_c:
                    walls.add((wall_r, c))
            lip_c = size // 2 + rng.choice([-1, 0, 1])
            side = -1 if rng.random() < 0.5 else 1
            for step in (1, 2):
                lr = wall_r + side * step
                if 0 <= lr < size:
                    walls.add((lr, lip_c))
            for r in range(size):
                for c in range(size):
                    if rng.random() < 0.08:
                        walls.add((r, c))
            top_side = side < 0
            start_r = rng.randrange(0, wall_r) if top_side else rng.randrange(wall_r + 1, size)
            goal_r = rng.randrange(wall_r + 1, size) if top_side else rng.randrange(0, wall_r)
            start = (start_r, lip_c - 1 if gap_c == size - 1 else lip_c + 1)
            goal = (goal_r, rng.randrange(size))

        if not _in_bounds(*start, size) or not _in_bounds(*goal, size):
            continue
        if start == goal or start in walls or goal in walls:
            continue
        fw = frozenset(walls)
        dist = bfs_distances(fw, goal, size)
        if start in dist and dist[start] >= 4:
            return NavInstance(walls=fw, start=start, goal=goal, is_ood=True)
    raise RuntimeError("Failed to generate solvable OOD instance")


class FastPriorPolicy:
    """Cheap tabular heuristic trained from canonical BFS demonstrations."""

    def __init__(self, prior_strength: float = 3.0) -> None:
        self.prior_strength = prior_strength
        self.table: Dict[Tuple, Counter] = {}

    def train(self, instances: Sequence[NavInstance]) -> None:
        """Fit local action counts using one canonical shortest-path action per state.

        Using a single deterministic tie-break (U, D, L, R) prevents artificial 50/50
        probability splitting on open diagonals where multiple actions are equally optimal.
        """
        self.table.clear()
        for inst in instances:
            dist = bfs_distances(inst.walls, inst.goal)
            for pos, d in dist.items():
                if d == 0:
                    continue
                r, c = pos
                chosen = None
                for name, dr, dc in ACTIONS:
                    nr, nc = r + dr, c + dc
                    if (nr, nc) in dist and dist[(nr, nc)] == d - 1:
                        chosen = name
                        break
                if chosen is None:
                    continue
                key = extract_local_key(inst.walls, pos, inst.goal)
                counter = self.table.setdefault(key, Counter())
                counter[chosen] += 1

    def predict(self, inst: NavInstance) -> Tuple[str, float, bool]:
        """Return (action, confidence_in_0_1, is_seen_key)."""
        key = extract_local_key(inst.walls, inst.start, inst.goal)
        counter = self.table.get(key)
        if not counter:
            return _greedy_fallback(inst.walls, inst.start, inst.goal), 0.0, False
        total = sum(counter.values())
        best_action, best_count = max(
            counter.items(),
            key=lambda kv: (kv[1], kv[0]),
        )
        p_max = best_count / total
        familiarity = total / (total + self.prior_strength)
        confidence = p_max * familiarity
        return best_action, confidence, True


def run_seed(
    seed: int,
    shift_level: float,
    num_train: int = 35,
    num_test: int = 120,
    confidence_threshold: float = 0.65,
    prior_strength: float = 3.0,
) -> dict:
    """Execute one seed of Experiment 1 at a fixed OOD shift level."""
    train_rng = make_rng(seed, "exp1_train")
    test_rng = make_rng(seed, f"exp1_test_{shift_level:.2f}")
    route_rng = make_rng(seed, f"exp1_randroute_{shift_level:.2f}")

    train_instances = [sample_in_dist_instance(train_rng) for _ in range(num_train)]
    fast_policy = FastPriorPolicy(prior_strength=prior_strength)
    fast_policy.train(train_instances)

    num_ood = int(round(num_test * shift_level))
    test_instances: List[NavInstance] = []
    for i in range(num_test):
        if i < num_ood:
            test_instances.append(sample_ood_instance(test_rng))
        else:
            test_instances.append(sample_in_dist_instance(test_rng))
    test_rng.shuffle(test_instances)

    records = []
    unseen_count = 0
    for inst in test_instances:
        optimal_set = bfs_optimal_actions(inst.walls, inst.start, inst.goal)
        fast_act, conf, seen = fast_policy.predict(inst)
        if not seen:
            unseen_count += 1
        fast_correct = 1.0 if fast_act in optimal_set else 0.0
        use_slow = conf < confidence_threshold
        records.append((fast_correct, use_slow))

    gated_slow_count = sum(1 for _, u in records if u)
    rand_indices = set(route_rng.sample(range(num_test), gated_slow_count)) if gated_slow_count > 0 else set()

    policies: Dict[str, dict] = {}
    for name in ("always_fast", "always_slow", "confidence_gated", "random_route"):
        correct_sum = 0.0
        cost_sum = 0.0
        slow_calls = 0
        for idx, (fast_ok, gate_slow) in enumerate(records):
            if name == "always_fast":
                call_slow = False
            elif name == "always_slow":
                call_slow = True
            elif name == "confidence_gated":
                call_slow = gate_slow
            else:
                call_slow = idx in rand_indices

            if call_slow:
                correct_sum += 1.0
                cost_sum += SLOW_COST
                slow_calls += 1
            else:
                correct_sum += fast_ok
                cost_sum += FAST_COST

        mean_acc = correct_sum / num_test
        mean_cost = cost_sum / num_test
        efficiency = mean_acc / mean_cost
        policies[name] = {
            "accuracy": mean_acc,
            "cost": mean_cost,
            "efficiency": efficiency,
            "slow_rate": slow_calls / num_test,
        }

    return {
        "seed": seed,
        "shift_level": shift_level,
        "unseen_key_rate": unseen_count / num_test,
        "policies": policies,
    }


def run_benchmark(
    seeds: Sequence[int],
    shift_levels: Sequence[float] = (0.0, 0.25, 0.50, 0.75),
    num_train: int = 35,
    num_test: int = 120,
    confidence_threshold: float = 0.65,
    prior_strength: float = 3.0,
) -> dict:
    """Run Experiment 1 across all shift levels and seeds."""
    results_by_shift = {}
    for shift in shift_levels:
        per_seed = [
            run_seed(
                seed=s,
                shift_level=shift,
                num_train=num_train,
                num_test=num_test,
                confidence_threshold=confidence_threshold,
                prior_strength=prior_strength,
            )
            for s in seeds
        ]
        summary = {}
        for pol in ("always_fast", "always_slow", "confidence_gated", "random_route"):
            summary[pol] = {
                "accuracy": summarize_with_ci95([r["policies"][pol]["accuracy"] for r in per_seed]),
                "cost": summarize_with_ci95([r["policies"][pol]["cost"] for r in per_seed]),
                "efficiency": summarize_with_ci95([r["policies"][pol]["efficiency"] for r in per_seed]),
                "slow_rate": summarize_with_ci95([r["policies"][pol]["slow_rate"] for r in per_seed]),
            }
        gated_minus_random_acc = paired_diff_ci95(
            [r["policies"]["confidence_gated"]["accuracy"] for r in per_seed],
            [r["policies"]["random_route"]["accuracy"] for r in per_seed],
        )
        results_by_shift[f"{int(round(shift * 100))}%"] = {
            "shift_level": shift,
            "unseen_key_rate": summarize_with_ci95([r["unseen_key_rate"] for r in per_seed]),
            "policies": summary,
            "gated_minus_random_accuracy": gated_minus_random_acc,
        }

    return {
        "experiment": "exp1_confidence_gated_routing",
        "config": {
            "grid_size": GRID_SIZE,
            "fast_cost": FAST_COST,
            "slow_cost": SLOW_COST,
            "num_seeds": len(seeds),
            "seeds": list(seeds),
            "num_train": num_train,
            "num_test": num_test,
            "confidence_threshold": confidence_threshold,
            "prior_strength": prior_strength,
            "shift_levels": list(shift_levels),
        },
        "results": results_by_shift,
    }
