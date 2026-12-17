# PaperRoute

PaperRoute is the cooperative's newsletter delivery register contract. It tracks subscribers across routes 1 through 12, with subscriptions lasting 1 to 52 weeks. Renewing extends a subscription from its current end date, and only the dispatcher can move a subscriber between routes.

Read the full guides:

- docs/subscribers.md — subscribing, checking end dates, renewing and cancelling
- docs/dispatcher.md — moving subscribers and producing weekly drop lists
- docs/integration.md — function and event reference, with examples