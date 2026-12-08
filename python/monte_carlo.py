"""Monte Carlo option pricing under geometric Brownian motion."""
import math
import random


def monte_carlo_price(S, K, T, r, sigma, option_type="call", n=100_000, seed=42, antithetic=True):
    """Estimate the option price and its standard error.

    With antithetic=True each sample averages the payoff for a random shock z
    and its mirror -z, which lowers variance.
    Returns (price, standard_error, convergence) where convergence is a list
    of (samples_used, running_mean, running_se).
    """
    rng = random.Random(seed)
    is_call = option_type == "call"
    drift = (r - sigma ** 2 / 2) * T
    vol = sigma * math.sqrt(T)
    discount = math.exp(-r * T)

    def payoff(z):
        S_T = S * math.exp(drift + vol * z)
        intrinsic = max(S_T - K, 0) if is_call else max(K - S_T, 0)
        return discount * intrinsic

    total = total_sq = 0.0
    convergence = []
    next_checkpoint = 10
    for i in range(1, n + 1):
        z = rng.gauss(0, 1)
        x = (payoff(z) + payoff(-z)) / 2 if antithetic else payoff(z)
        total += x
        total_sq += x * x
        if i == next_checkpoint or i == n:
            mean = total / i
            variance = max(total_sq / i - mean * mean, 0)
            convergence.append((i, mean, math.sqrt(variance / i)))
            next_checkpoint = math.ceil(next_checkpoint * 1.15)

    _, price, se = convergence[-1]
    return price, se, convergence


def sample_paths(S, r, sigma, T, count=10, steps=100, seed=42):
    """A few GBM price paths, each a list of (time, price)."""
    rng = random.Random(seed)
    dt = T / steps
    drift = (r - sigma ** 2 / 2) * dt
    vol = sigma * math.sqrt(dt)
    paths = []
    for _ in range(count):
        x = S
        path = [(0.0, x)]
        for i in range(1, steps + 1):
            x *= math.exp(drift + vol * rng.gauss(0, 1))
            path.append((i * dt, x))
        paths.append(path)
    return paths
