# Checking your membership level

## Step 1: Find your level

Call the view `levelOf(member)` with your wallet address. It returns your current membership level as a number from 1 to 4, or indicates that you are not a member if you have no badge.

## Step 2: Read what your level means

Level 1 is Stargazer. Level 2 is Observer. Level 3 is Imager. Level 4 is Mentor.

## Step 3: Understand why badges cannot be sent

ClubBadge has no transfer functions. A badge is tied to the wallet it was issued to and cannot be sent to another wallet.

## Step 4: Know what to do if you change wallets

If you change wallets, contact the registrar. The brief does not state how a badge is moved to a new wallet, so this is an open question.

## Step 5: Check how many members there are

Call `memberCount` to see the total number of members, or `countAtLevel(level)` to see how many members hold a specific level.