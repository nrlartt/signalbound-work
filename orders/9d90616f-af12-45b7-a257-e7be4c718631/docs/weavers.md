# Weaver Guide

Use this guide to check a dye lot before you warp cloth.

## 1. Look up a lot id

Ask the master dyer for the lot id. Use the lotOf view with that id to read the lot's plant, mordant, and cloth weight. If the view returns no lot, the id does not exist.

## 2. Check lightfast status

Read the lightfastCount view to see how many lots have been marked lightfast. Check the individual lot record to see whether its lightfast test passed. Only lots marked lightfast by the master dyer are confirmed.

## 3. Match plant and mordant specs

Compare the plant and mordant on the lot record with your warping specification. Confirm the plant name and mordant name match exactly before you begin.

## 4. Confirm cloth weight

Check that the clothGrams on the lot matches the amount of cloth you plan to warp. The log records weights from 50 to 50000 grams.

## 5. Proceed to warping

Once the lot id, lightfast status, plant, mordant, and weight all match your specification, you may warp the cloth. Record any mismatch and return the lot to the master dyer before warping.

Open questions: none beyond the contract address and creation block noted in README.md.