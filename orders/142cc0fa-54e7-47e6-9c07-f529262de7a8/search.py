import json, itertools
result = []
for n in range(1000000):
    s = str(n**2)
    if s.endswith(str(n)):
        result.append(n)
print(json.dumps({"limit": 1000000, "count": len(result), "numbers": result, "first_five": result[:5], "largest": result[-1], "square_of_largest": result[-1]**2}))
