# Subscribers

## Subscribe to a route

1. Choose a route number from 1 to 12.
2. Call subscribe(route, weeks) with a week count from 1 to 52.
3. The contract records your subscription and emits a Subscribed event.

## Check your end date

1. Call subscriptionOf with your address.
2. Read the returned end value to see when your subscription runs out.

## Renew early

1. Call subscribe(route, weeks) again before your current subscription ends.
2. The new weeks are added to your current end date, so your subscription runs longer without a gap.

## Cancel

1. Call cancel().
2. Your subscription is removed and a Cancelled event is emitted.

## What each error means for a subscriber

- NoSuchRoute: the route number you chose is not between 1 and 12.
- BadWeeks: the week count you requested is not between 1 and 52.
- NotSubscribed: you tried to cancel or renew but have no active subscription.

## Worked example: renewing with three weeks left

Your subscription on route 4 ends in three weeks. You call subscribe(4, 6). The contract adds six weeks to your current end date, so your subscription now ends nine weeks from today. A Subscribed event is emitted with the updated end.