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

## Deploy on GitHub Pages
Push to a repo, then Settings > Pages > deploy from the `main` branch root.

## Model notes
Black-Scholes assumes no dividends, constant volatility and a constant risk-free rate. Theta is per calendar day, vega per 1% volatility, rho per 1% rate.

## Author
Designed and built by [Kush Jain](https://github.com/kushjain2007) as a hands-on project to learn derivatives pricing, Monte Carlo methods and market microstructure by implementing them from scratch.
