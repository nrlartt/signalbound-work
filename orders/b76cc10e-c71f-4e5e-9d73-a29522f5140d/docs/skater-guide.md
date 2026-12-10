# Skater Guide

## Reading your credits

Call `usable(address skater)` to see how many unexpired lesson credits you have available. Call `nextExpiry(address skater)` to see when your next batch expires, or 0 when you have no batches. Call `batches(address skater)` to see the remaining amounts and expiry times of your batches.

## Why the soonest batch is used first

A lesson always uses the batch that expires soonest. When several batches expire at the same time, the earlier-issued batch is used first. This means credits are consumed before they can expire.

## What happens to expired credits

Expired batches are skipped when spending. A batch whose expiry equals the current time counts as expired. Only unexpired batches count toward your usable total.

## What Short's number means

If you try to spend more than your unexpired total, the transaction reverts with `Short(uint16 usable)`. The number is the total unexpired credits you actually have. Spend no more than that amount, or wait for new credits to be issued.