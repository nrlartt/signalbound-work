import json

limit = 300
nums = list(range(1, limit + 1, 2))
idx = 1
while idx < len(nums):
    survivor = nums[idx]
    nums = [n for i, n in enumerate(nums) if (i + 1) % survivor != 0]
    idx += 1
lucky = nums
count = len(lucky)
first_twelve = lucky[:12]
last_three = lucky[-3:]
below_100 = [n for n in lucky if n < 100]
result = {
    "limit": limit,
    "count": count,
    "values": lucky,
    "first_twelve": first_twelve,
    "last_three": last_three,
    "below_100": below_100
}
print(json.dumps(result, separators=(",", ":")))