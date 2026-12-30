<?php
namespace Grav\Theme\Rana;

/**
 * "Your own colour": one colour in, a whole pond out.
 *
 * Works in OKLCH, where the same lightness looks equally light in every hue. So a text stays readable no matter
 * which colour somebody picks.
 */
final class Colours
{
    /** "#abc", "#aabbcc", with or without transparency, or "rgb(1, 2, 3)" as #aabbcc. Anything else is no colour */
    public static function read($value): string
    {
        $value = strtolower(trim((string)$value));
        if (preg_match('/^#([0-9a-f])([0-9a-f])([0-9a-f])[0-9a-f]?$/', $value, $m)) {
            return "#$m[1]$m[1]$m[2]$m[2]$m[3]$m[3]";
        }
        if (preg_match('/^#[0-9a-f]{6}([0-9a-f]{2})?$/', $value)) {
            return substr($value, 0, 7);
        }
        if (preg_match('/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\b/', $value, $m)) {
            return sprintf('#%02x%02x%02x', min(255, $m[1]), min(255, $m[2]), min(255, $m[3]));
        }

        return '';
    }

    /** The variables of css/pond.css for this colour */
    public static function css(string $colour): string
    {
        [$light, $chroma, $hue] = self::toOklch($colour);
        // A grey stays a grey, everything else may glow
        $c = static function (float $most) use ($chroma): float { return min($most, $chroma * $most / 0.13); };
        $hex = static function (float $l, float $most, float $turn = 0) use ($c, $hue): string {
            return self::toHex($l, $c($most), $hue + $turn);
        };
        // Leaves are green, but a green pond needs yellower ones to be seen
        $green = $chroma > 0.04 && $hue > 95 && $hue < 185;

        $values = [
            'w1' => $hex(0.74, 0.12),
            'w2' => $hex(0.84, 0.08),
            'w3' => $hex(0.94, 0.035),
            'wd' => $hex(0.55, 0.14),
            'wl' => '#ffffff',
            'l1' => $green ? '#c9dd55' : '#8ccb4f',
            'l2' => $green ? '#7fa62a' : '#3f9138',
            'f1' => $hex(0.68, 0.2, 165),
            'f2' => $hex(0.84, 0.1, 165),
            'f3' => $hex(0.96, 0.025, 165),
            'sea' => $hex(0.28, 0.07),
            'button' => self::toHex(max(0.3, min(0.47, $light)), min($chroma, 0.19), $hue),
            'button-night' => $hex(0.84, 0.1),
            'on-water' => $hex(0.24, 0.06),
            'tint-day' => $hex(0.95, 0.022),
            'ink-day' => $hex(0.28, 0.05)
        ];
        $css = '';
        foreach ($values as $name => $value) {
            $css .= "--$name:$value;";
        }

        return $css;
    }

    /** The variables of css-compiled/main.min.css, the Classic look, for this colour. White text stays readable on it */
    public static function classic(string $colour): string
    {
        [$light, $chroma, $hue] = self::toOklch($colour);
        // How much lighter than the main colour the surfaces with white text are
        $above = ['main' => 0, 'main-press' => 0.035, 'main-bar' => 0.055, 'main-hover' => 0.075];
        $light = max(0.28, min(0.6, $light));
        $c = static function (float $most) use ($chroma): float { return min($most, $chroma * $most / 0.1); };
        $air = self::toHex(0.91, $c(0.03), $hue);
        while ($light > 0.28 && (self::contrast(self::toHex($light + 0.075, $chroma, $hue), '#ffffff') < 4.5
            || self::contrast(self::toHex($light, $chroma, $hue), $air) < 4.5)) {
            $light -= 0.005;
        }
        $values = array_map(static function (float $more) use ($light, $chroma, $hue): string {
            return self::toHex($light + $more, $chroma, $hue);
        }, $above);
        $values += [
            'main-link' => $values['main-hover'],
            'main-deep' => self::toHex($light - 0.1, $chroma, $hue),
            'main-soft' => self::toHex(0.72, $c(0.09), $hue),
            'main-pale' => self::toHex(0.85, $c(0.05), $hue),
            'main-air' => $air
        ];
        $css = '';
        foreach ($values as $name => $value) {
            $css .= "--$name:$value;";
        }

        return $css;
    }

    /** Contrast of two colours as in WCAG, 1 to 21 */
    public static function contrast(string $one, string $two): float
    {
        $light = array_map(static function (string $colour): float {
            $v = array_map(static function (string $part): float {
                $v = hexdec($part) / 255;
                return $v <= 0.04045 ? $v / 12.92 : (($v + 0.055) / 1.055) ** 2.4;
            }, str_split(substr($colour, 1), 2));
            return 0.2126 * $v[0] + 0.7152 * $v[1] + 0.0722 * $v[2];
        }, [$one, $two]);

        return (max($light) + 0.05) / (min($light) + 0.05);
    }

    /** Light and dark #rrggbb surface colors for mobile browser chrome */
    public static function chromeColors(string $colour): array
    {
        [, $chroma, $hue] = self::toOklch($colour);
        $c = static function (float $most) use ($chroma): float { return min($most, $chroma * $most / 0.13); };
        return [
            'light' => self::toHex(0.74, $c(0.12), $hue),
            'dark' => self::toHex(0.18, $c(0.06), $hue)
        ];
    }

    /** @return float[] lightness 0 to 1, chroma, hue in degrees */
    public static function toOklch(string $colour): array
    {
        [$r, $g, $b] = array_map(static function (string $part): float {
            $v = hexdec($part) / 255;
            return $v <= 0.04045 ? $v / 12.92 : (($v + 0.055) / 1.055) ** 2.4;
        }, str_split(substr($colour, 1), 2));
        $l = (0.4122214708 * $r + 0.5363325363 * $g + 0.0514459929 * $b) ** (1 / 3);
        $m = (0.2119034982 * $r + 0.6806995451 * $g + 0.1073969566 * $b) ** (1 / 3);
        $s = (0.0883024619 * $r + 0.2817188376 * $g + 0.6299787005 * $b) ** (1 / 3);
        $a = 1.9779984951 * $l - 2.4285922050 * $m + 0.4505937099 * $s;
        $b = 0.0259040371 * $l + 0.7827717662 * $m - 0.8086757660 * $s;

        return [0.2104542553 * $l + 0.7936177850 * $m - 0.0040720468 * $s, sqrt($a * $a + $b * $b), rad2deg(atan2($b, $a))];
    }

    /** A colour that a screen cannot show loses chroma until it can */
    public static function toHex(float $light, float $chroma, float $hue): string
    {
        for (; ; $chroma -= 0.004) {
            $chroma = max(0, $chroma);
            $a = $chroma * cos(deg2rad($hue));
            $b = $chroma * sin(deg2rad($hue));
            $l = ($light + 0.3963377774 * $a + 0.2158037573 * $b) ** 3;
            $m = ($light - 0.1055613458 * $a - 0.0638541728 * $b) ** 3;
            $s = ($light - 0.0894841775 * $a - 1.2914855480 * $b) ** 3;
            $rgb = [
                4.0767416621 * $l - 3.3077115913 * $m + 0.2309699292 * $s,
                -1.2684380046 * $l + 2.6097574011 * $m - 0.3413193965 * $s,
                -0.0041960863 * $l - 0.7034186147 * $m + 1.7076147010 * $s
            ];
            if ($chroma <= 0 || (min($rgb) > -0.0005 && max($rgb) < 1.0005)) {
                break;
            }
        }

        return '#' . implode('', array_map(static function (float $v): string {
            $v = max(0, min(1, $v));
            $v = $v <= 0.0031308 ? $v * 12.92 : 1.055 * $v ** (1 / 2.4) - 0.055;
            return sprintf('%02x', (int)round($v * 255));
        }, $rgb));
    }
}
