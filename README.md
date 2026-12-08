# Quant Playground

Interactive quant-finance demos that run entirely in the browser. Plain HTML, CSS and JavaScript, no frameworks and no build step.

## Features
- **Options pricer**: Black-Scholes price and Greeks (delta, gamma, vega, theta, rho) with live charts of value and Greeks against spot.
- **Monte Carlo simulator**: geometric Brownian motion paths, a price estimate with standard error, a convergence chart against the exact Black-Scholes price, and antithetic variates for variance reduction.
- **Order book simulator**: limit and market orders matched with price-time priority, a market depth chart, a trade log and random order flow.

## Run locally
Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Tests
`node test.js` checks Black-Scholes against known values, put-call parity, Monte Carlo convergence and order matching.

## Structure
- `math.js`: pricing, Monte Carlo and order book logic (no DOM, testable in Node)
- `chart.js`: small canvas charting helper
- `app.js`: UI wiring
- `index.html`, `style.css`: layout and styling


## Python version
The same maths is also written in plain Python (standard library only) in `python/`, which is easier to read and experiment with:
- `pricing.py`: Black-Scholes price and Greeks
- `monte_carlo.py`: Monte Carlo pricing with antithetic variates and GBM sample paths
- `order_book.py`: limit order book with price-time priority
- `test_quant.py`: run `python3 python/test_quant.py`

The website still uses `math.js` because browsers cannot run Python.

## Model notes
Black-Scholes assumes no dividends, constant volatility and a constant risk-free rate. Theta is per calendar day, vega per 1% volatility, rho per 1% rate.


