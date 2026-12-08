"""Black-Scholes option pricing and Greeks (standard library only)."""
import math


def pdf(x):
    """Standard normal probability density."""
    return math.exp(-x * x / 2) / math.sqrt(2 * math.pi)


def cdf(x):
    """Standard normal cumulative distribution."""
    return 0.5 * (1 + math.erf(x / math.sqrt(2)))


def black_scholes(S, K, T, r, sigma, option_type="call"):
    """Return price and Greeks.

    S: spot, K: strike, T: years to expiry, r: risk-free rate (0.05 = 5%),
    sigma: volatility (0.2 = 20%).
    Units: vega per 1% vol, rho per 1% rate, theta per calendar day.
    """
    is_call = option_type == "call"

    # At expiry (or zero vol) the option is just its intrinsic value.
    if T <= 0 or sigma <= 0:
        value = max(S - K, 0) if is_call else max(K - S, 0)
        delta = (1 if S > K else 0) if is_call else (-1 if S < K else 0)
        return {"price": value, "delta": delta, "gamma": 0, "vega": 0, "theta": 0, "rho": 0}

    sqrt_T = math.sqrt(T)
    d1 = (math.log(S / K) + (r + sigma ** 2 / 2) * T) / (sigma * sqrt_T)
    d2 = d1 - sigma * sqrt_T
    discounted_K = K * math.exp(-r * T)

    if is_call:
        price = S * cdf(d1) - discounted_K * cdf(d2)
        delta = cdf(d1)
    else:
        price = discounted_K * cdf(-d2) - S * cdf(-d1)
        delta = cdf(d1) - 1

    gamma = pdf(d1) / (S * sigma * sqrt_T)
    vega = S * pdf(d1) * sqrt_T / 100

    decay = -S * pdf(d1) * sigma / (2 * sqrt_T)
    if is_call:
        theta = (decay - r * discounted_K * cdf(d2)) / 365
        rho = T * discounted_K * cdf(d2) / 100
    else:
        theta = (decay + r * discounted_K * cdf(-d2)) / 365
        rho = -T * discounted_K * cdf(-d2) / 100

    return {"price": price, "delta": delta, "gamma": gamma, "vega": vega, "theta": theta, "rho": rho}
