# Dispatcher

## Checklist for moving subscribers between routes

1. Confirm you are the dispatcher. Only the dispatcher may call moveRoute.
2. Verify the subscriber has an active subscription using subscriptionOf or isActive.
3. Confirm the target route is between 1 and 12.
4. Call moveRoute with the subscriber address, the current route and the target route.
5. Confirm the Moved event was emitted.

## Producing a weekly drop list per route

1. Call activeOnRoute for each route from 1 to 12 to list active subscribers.
2. Review the Subscribed, Cancelled and Moved events to catch changes since the last drop list.
3. Combine the active subscriber view with the event history to build the final drop list for each route.

## Open questions

- The brief does not state how the dispatcher is set or who the current dispatcher is.