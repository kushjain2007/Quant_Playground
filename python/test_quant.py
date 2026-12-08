"""Run with: python3 test_quant.py"""
from pricing import black_scholes
from monte_carlo import monte_carlo_price
from order_book import OrderBook
import math

call = black_scholes(100, 100, 1, 0.05, 0.2, "call")
put = black_scholes(100, 100, 1, 0.05, 0.2, "put")
assert abs(call["price"] - 10.4506) < 1e-3
assert abs(put["price"] - 5.5735) < 1e-3
# put-call parity: C - P = S - K*e^(-rT)
assert abs(call["price"] - put["price"] - (100 - 100 * math.exp(-0.05))) < 1e-6

price, se, _ = monte_carlo_price(100, 100, 1, 0.05, 0.2, "call", n=200_000)
assert abs(price - call["price"]) < 4 * se

book = OrderBook()
book.add("sell", 101, 10)
book.add("sell", 100, 5)
book.add("buy", 99, 8)
order = book.add("buy", 101, 12)
assert order.qty == 0
assert [(t["price"], t["qty"]) for t in book.trades] == [(100, 5), (101, 7)]

print("all tests passed")
