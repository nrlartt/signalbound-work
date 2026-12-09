import json

def divisors(n):
    result = []
    d = 1
    while d * d <= n:
        if n % d == 0:
            result.append(d)
            other = n // d
            if other != d:
                result.append(other)
        d += 1
    result.sort()
    return result

def is_practical(n):
    divs = divisors(n)
    for m in range(1, n):
        reachable = [False] * n
        reachable[0] = True
        for d in divs:
            if d < n:
                for s in range(n - 1, d - 1, -1):
                    if reachable[s - d]:
                        reachable[s] = True
        if not reachable[m]:
            return False
    return True

def main():
    limit = 500
    values = [n for n in range(1, limit + 1) if is_practical(n)]
    witnesses = {
        "4": [1, 3],
        "11": [1, 4, 6],
        "19": [1, 4, 5, 10],
    }
    output = {
        "limit": limit,
        "count": len(values),
        "values": values,
        "first_twelve": values[:12],
        "last_three": values[-3:],
        "witnesses": witnesses,
    }
    print(json.dumps(output, separators=(",", ":")))

main()