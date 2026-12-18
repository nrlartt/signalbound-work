# Looking up glazes as a potter

This guide walks you through checking a glaze before you mix a bucket.

## 1. Look up a glaze by id

Call the `glazeOf` view with a glaze id. It returns the glaze's name, cone rating, formula hash, whether it is approved for beginners, and whether it is retired. If no glaze exists for that id, the contract reverts with `NoSuchGlaze`.

## 2. Check whether the glaze is beginner-safe

Read the `approvedForBeginners` flag returned by `glazeOf`. A value of true means the head glazer has approved this glaze for beginners. A value of false means it is not approved for beginners.

## 3. Check whether the glaze is retired

Read the `retired` flag returned by `glazeOf`. A value of true means this batch has been retired and should not be used. A value of false means it is active.

## 4. Verify the formula hash before mixing

Compare the `formulaHash` returned by `glazeOf` against the hash on your tested recipe sheet. If they do not match exactly, do not mix the bucket. The contract stores the hash but does not check it for you at mix time.

## 5. Note the cone rating

The `cone` value returned by `glazeOf` is an integer from 1 to 12. Use it to select the correct firing temperature for your kiln.

Open question: what is the exact byte format of formulaHash?