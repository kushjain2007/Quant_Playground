"""Limit order book with price-time priority."""
from dataclasses import dataclass


@dataclass
class Order:
    id: int
    side: str      # "buy" or "sell"
    price: float
    qty: int
    time: int


class OrderBook:
    def __init__(self):
        self.bids = []    # best (highest) price first
        self.asks = []    # best (lowest) price first
        self.trades = []  # dicts: price, qty, buyer, seller
        self._next_id = 0
        self._clock = 0

    def add(self, side, price, qty):
        """Add an order, match it against the book, rest any remainder.

        Use price=float('inf') for a market buy or float('-inf') for a market
        sell: it trades what it can and never rests in the book.
        """
        self._next_id += 1
        self._clock += 1
        order = Order(self._next_id, side, price, qty, self._clock)
        is_buy = side == "buy"
        opposite = self.asks if is_buy else self.bids

        def crosses(resting):
            return price >= resting.price if is_buy else price <= resting.price

        while order.qty > 0 and opposite and crosses(opposite[0]):
            resting = opposite[0]
            filled = min(order.qty, resting.qty)
            self.trades.append({
                "price": resting.price,  # trades happen at the resting order's price
                "qty": filled,
                "buyer": order.id if is_buy else resting.id,
                "seller": resting.id if is_buy else order.id,
            })
            order.qty -= filled
            resting.qty -= filled
            if resting.qty == 0:
                opposite.pop(0)

        if order.qty > 0 and price not in (float("inf"), float("-inf")):
            own = self.bids if is_buy else self.asks
            own.append(order)
            if is_buy:
                own.sort(key=lambda o: (-o.price, o.time))
            else:
                own.sort(key=lambda o: (o.price, o.time))
        return order

    @staticmethod
    def levels(orders):
        """Combine orders at the same price into [price, total_qty] rows."""
        out = []
        for o in orders:
            if out and out[-1][0] == o.price:
                out[-1][1] += o.qty
            else:
                out.append([o.price, o.qty])
        return out
