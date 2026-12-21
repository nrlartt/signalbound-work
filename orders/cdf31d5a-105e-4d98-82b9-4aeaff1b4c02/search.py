import json

def poly_eval(coeffs, x):
    result = 0
    for c in coeffs:
        result = result * x + c
    return result

def bisect_root(coeffs, lo, hi, tol):
    flo = poly_eval(coeffs, lo)
    fhi = poly_eval(coeffs, hi)
    if flo == 0:
        return lo
    if fhi == 0:
        return hi
    if flo * fhi > 0:
        return None
    for _ in range(200):
        mid = (lo + hi) / 2.0
        fmid = poly_eval(coeffs, mid)
        if abs(fmid) < tol:
            return mid
        if flo * fmid <= 0:
            hi = mid
            fhi = fmid
        else:
            lo = mid
            flo = fmid
    return (lo + hi) / 2.0

def product(items, repeat):
    pools = [tuple(items) for _ in range(repeat)]
    result = [[]]
    for pool in pools:
        result = [x + [y] for x in result for y in pool]
    return [tuple(x) for x in result]

lehmer_coeffs = [1, 1, 0, -1, -1, -1, -1, -1, 0, 1, 1]
lehmer_palindromic = lehmer_coeffs == list(reversed(lehmer_coeffs))
lehmer_at_0 = poly_eval(lehmer_coeffs, 0)
lehmer_at_1 = poly_eval(lehmer_coeffs, 1)
lehmer_at_minus_1 = poly_eval(lehmer_coeffs, -1)
lehmer_root = bisect_root(lehmer_coeffs, 1.0, 4.0, 1e-14)
lehmer_residual = abs(poly_eval(lehmer_coeffs, lehmer_root))
deg46_checked = 0
deg46_with_root_gt1 = 0
deg46_min_root = None
for degree in (4, 6):
    for middle in product((-1, 0, 1), repeat=degree - 1):
        coeffs = [1] + list(middle) + [1]
        deg46_checked = deg46_checked + 1
        root = bisect_root(coeffs, 1.0, 4.0, 1e-14)
        if root is not None:
            deg46_with_root_gt1 = deg46_with_root_gt1 + 1
            if deg46_min_root is None or root < deg46_min_root:
                deg46_min_root = root
result = {
    "problem": "JSP-000025",
    "lehmer_coeffs": lehmer_coeffs,
    "lehmer_palindromic": lehmer_palindromic,
    "lehmer_at_0": lehmer_at_0,
    "lehmer_at_1": lehmer_at_1,
    "lehmer_at_minus_1": lehmer_at_minus_1,
    "lehmer_root_12dp": "%.12f" % lehmer_root,
    "lehmer_residual": "%.3e" % lehmer_residual,
    "deg46_checked": deg46_checked,
    "deg46_with_root_gt1": deg46_with_root_gt1,
    "deg46_min_root_6dp": "%.6f" % deg46_min_root if deg46_min_root is not None else None,
}
print(json.dumps(result, separators=(",", ":")))