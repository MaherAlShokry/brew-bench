#!/usr/bin/env python3
"""Give the test app (Brew Bench Test) its own launcher icon, so it can't be mistaken for the real app.

Run on the Android project before a test build (the Build Android APK workflow does, on every branch but main):
    python3 tools/test_icons.py [android/app/src/main/res]

Every adaptive launcher icon (the default and each icon choice in Settings, light and dark) keeps its own logo but gets
the test background: teal with soft diagonal stripes instead of the icon's espresso or colour. The themed (monochrome)
layer is dropped, so a phone set to themed icons shows the test app in its own colours too. Nothing is committed: the
workflow runs this on its own checkout.
"""
import pathlib, re, sys

res = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'android/app/src/main/res')
assert (res / 'mipmap-anydpi-v26').is_dir(), f'no adaptive icons in {res}'

TEAL, STRIPE = '#1E6F66', '#2B8A7E'
# 108 x 108 dp, the adaptive icon's full canvas: a teal square with stripes 9 dp wide, 18 dp apart, at 45 degrees.
stripes = ''.join(f'M{x},0 L{x + 9},0 L{x + 9 - 108},108 L{x - 108},108 Z ' for x in range(0, 216 + 1, 18))
(res / 'drawable').mkdir(exist_ok=True)
(res / 'drawable' / 'ic_test_bg.xml').write_text(f'''<?xml version="1.0" encoding="utf-8"?>
<!-- The test app's icon background (tools/test_icons.py). -->
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="{TEAL}" android:pathData="M0,0 H108 V108 H0 Z"/>
    <path android:fillColor="{STRIPE}" android:pathData="{stripes.strip()}"/>
</vector>
''', encoding='utf-8')

bg = re.compile(r'<background\b[^>]*/>|<background\b[^>]*>.*?</background>', re.S)
mono = re.compile(r'\s*<monochrome\b[^>]*/>|\s*<monochrome\b[^>]*>.*?</monochrome>', re.S)
n = 0
for d in ('mipmap-anydpi-v26', 'mipmap-night-anydpi-v26'):
    for f in sorted((res / d).glob('*.xml')):
        t = f.read_text(encoding='utf-8')
        if '<adaptive-icon' not in t:
            continue
        u = mono.sub('', bg.sub('<background android:drawable="@drawable/ic_test_bg"/>', t, count=1))
        assert '@drawable/ic_test_bg' in u, f'no background in {f}'
        f.write_text(u, encoding='utf-8')
        n += 1
print(f'Test icons: {n} adaptive icons on the teal test background')
