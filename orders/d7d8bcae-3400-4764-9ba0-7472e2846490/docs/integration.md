# Integration reference

## subscribe(route, weeks)

Parameters: route (1-12), weeks (1-52).
Return value: none stated.
Errors: NoSuchRoute, BadWeeks.
Example call: subscribe(3, 10)

## cancel()

Parameters: none.
Return value: none stated.
Errors: NotSubscribed.
Example call: cancel()

## moveRoute(subscriber, fromRoute, toRoute)

Parameters: subscriber address, fromRoute (1-12), toRoute (1-12).
Return value: none stated.
Errors: NoSuchRoute, NotDispatcher.
Example call: moveRoute(0xabc..., 3, 7)

## subscriptionOf(subscriber)

Parameters: subscriber address.
Return value: subscription end.
Errors: none stated.
Example call: subscriptionOf(0xabc...)

## isActive(subscriber)

Parameters: subscriber address.
Return value: whether the subscriber has an active subscription.
Errors: none stated.
Example call: isActive(0xabc...)

## activeOnRoute(route)

Parameters: route (1-12).
Return value: active subscribers on that route.
Errors: NoSuchRoute.
Example call: activeOnRoute(5)

## Events

### Subscribed

Parameters: subscriber, route, end.
Example: Subscribed(0xabc..., 3, 1720000000)

### Cancelled

Parameters: subscriber.
Example: Cancelled(0xabc...)

### Moved

Parameters: subscriber, fromRoute, toRoute.
Example: Moved(0xabc..., 3, 7)

## Rebuilding the current subscriber list from events

1. Start with an empty subscriber list.
2. Apply each Subscribed event to add or extend a subscription.
3. Apply each Cancelled event to remove a subscription.
4. Apply each Moved event to move a subscription from one route to another.
5. The remaining entries form the current subscriber list.

## Open questions

- The deployed contract address is not given.
- The start block for event indexing is not given.