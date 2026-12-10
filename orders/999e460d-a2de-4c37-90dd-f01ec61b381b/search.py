import json

def digit_product(n):
    product = 1
    while n > 0:
        digit = n % 10
        if digit == 0:
            return None
        product = product * digit
        n = n // 10
    return product

limit = 2000
values = []
for n in range(1, limit + 1):
    product = digit_product(n)
    if product is not None and n % product == 0:
        values.append(n)

result = {
    "limit": limit,
    "count": len(values),
    "values": values,
    "first_fifteen": values[:15],
    "last_three": values[-3:],
    "products": {
        "115": digit_product(115),
        "128": digit_product(128),
        "175": digit_product(175),
        "1715": digit_product(1715),
    },
}
print(json.dumps(result, separators=(",", ":")))