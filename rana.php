<?php
namespace Grav\Theme;

use Grav\Common\Data\Data;
use Grav\Common\Page\Interfaces\PageInterface;
use Grav\Common\Theme;
use Grav\Common\Yaml;
use Grav\Common\Utils;
use Grav\Theme\Rana\Colours;
use Grav\Theme\Rana\Pictures;
use Grav\Theme\Rana\Setup;
use Grav\Theme\Rana\Start;
use RocketTheme\Toolbox\Event\Event;
use Twig\TwigFunction;

require_once __DIR__ . '/classes/Colours.php';
require_once __DIR__ . '/classes/Pictures.php';
require_once __DIR__ . '/classes/Setup.php';
require_once __DIR__ . '/classes/Start.php';

class Rana extends Theme
{
    public static function getSubscribedEvents()
    {
        return [
            'onThemeInitialized' => ['onThemeInitialized', 100],
            'onAdminTwigTemplatePaths' => ['onAdminTwigTemplatePaths', 0],
            'onAdminSave' => ['onAdminSave', 0],
            'onPageContentProcessed' => ['onPageContentProcessed', 0],
            'onTwigInitialized' => ['onTwigInitialized', 0],
            'onTwigSiteVariables' => ['onTwigSiteVariables', 0]
        ];
    }

    /** Palette swatches for the Grav 1.7 and 2.0 Admin picker */
    public static function paletteSwatches(): array
    {
        return [
            'pond' => ['name' => 'Pond', 'bg' => '#a3d3d1', 'ink' => '#0e2f38', 'a1' => '#0f6674', 'a2' => '#ee7fa8', 'light' => '#6fb7bd', 'dark' => '#082026'],
            'mango' => ['name' => 'Mango', 'bg' => '#ffcb55', 'ink' => '#40190a', 'a1' => '#c23a10', 'a2' => '#2b8138', 'light' => '#ffb02a', 'dark' => '#291206'],
            'hibiscus' => ['name' => 'Hibiscus', 'bg' => '#f9a8be', 'ink' => '#470a23', 'a1' => '#b5124b', 'a2' => '#1d6b52', 'light' => '#f2769a', 'dark' => '#270715'],
            'chili' => ['name' => 'Chili', 'bg' => '#b92a16', 'ink' => '#fff5e9', 'a1' => '#ffc845', 'a2' => '#46842a', 'light' => '#8f1509', 'dark' => '#220604'],
            'midnight' => ['name' => 'Midnight', 'bg' => '#0b1f45', 'ink' => '#f5f1e3', 'a1' => '#d9a638', 'a2' => '#3f8278', 'light' => '#050d22', 'dark' => '#050d22'],
            'jade' => ['name' => 'Jade', 'bg' => '#58c19e', 'ink' => '#052e26', 'a1' => '#0a6651', 'a2' => '#ff7449', 'light' => '#1d9877', 'dark' => '#041f1a'],
            'festival' => ['name' => 'Festival', 'bg' => '#4a93f0', 'ink' => '#04153c', 'a1' => '#c5202b', 'a2' => '#ffd743', 'light' => '#1f63d6', 'dark' => '#071232'],
            'lilac' => ['name' => 'Lilac', 'bg' => '#b9abf0', 'ink' => '#1c1446', 'a1' => '#5a3fc0', 'a2' => '#ffa92b', 'light' => '#8f7be0', 'dark' => '#151030'],
            'ink' => ['name' => 'Ink', 'bg' => '#e5e9ea', 'ink' => '#14181a', 'a1' => '#c1211a', 'a2' => '#41494d', 'light' => '#d3d8db', 'dark' => '#111517'],
            'own' => ['name' => 'Your own colour', 'bg' => '#eef3f4', 'ink' => '#14283b', 'a1' => '#2f8490', 'a2' => '#8ccb4f', 'light' => '#6fb7bd', 'dark' => '#0b191e']
        ];
    }

    public static function paletteSwatchesJson(): string
    {
        return (string)json_encode(self::paletteSwatches(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }

    public function onAdminTwigTemplatePaths($event)
    {
        $paths = $event['paths'];
        $paths[] = __DIR__ . '/admin/templates';
        $event['paths'] = $paths;
    }

    /**
     * A site from Rana 1 whose files were replaced by hand has no `look` in its settings: keep it on Classic.
     * The admin of Grav 1.7 saved all settings of Rana 1. The one of Grav 2 leaves out everything that is still at its
     * default, so a missing `look` alone says nothing.
     */
    public function onThemeInitialized()
    {
        $file = $this->grav['locator']->findResource('config://themes/rana.yaml', true, false);
        if (!$file || !is_file($file)) {
            return;
        }
        $saved = Yaml::parse((string)file_get_contents($file));
        $new = ['look', 'palette', 'own_color', 'start_page', 'add_page', 'add_page_start', 'menu_position', 'scheme', 'scene', 'font', 'use_accent', 'accent'];
        if (is_array($saved) && !array_intersect_key($saved, array_flip($new))
            && isset($saved['desktop_min_width'], $saved['notice']['yellow'], $saved['notice']['red'], $saved['notice']['blue'], $saved['notice']['green'])) {
            $this->config->set('themes.rana.look', 'classic');
            $this->config->set('theme.look', 'classic');
        }
    }

    /** Somebody saves the settings of this theme in the admin */
    public function onAdminSave(Event $event)
    {
        $object = $event['object'];
        $file = $object instanceof Data ? $object->file() : null;
        if ($file && Utils::endsWith(str_replace('\\', '/', $file->filename()), '/themes/rana.yaml')) {
            Setup::save($object, 'rana');
        }
    }

    public function onPageContentProcessed(Event $event)
    {
        if (!$this->isAdmin()) {
            // Classic is left as it is: its own CSS may not expect a size
            $site = $this->config->get('theme.look', 'pond') === 'classic' ? null : $this->grav['uri']->rootUrl(false);
            $event['page']->setRawContent(Pictures::lazy((string)$event['page']->getRawContent(), $site));
        }
    }

    public function onTwigInitialized()
    {
        $this->grav['twig']->twig()->addFunction(new TwigFunction('rana_start', [$this, 'start']));
        $this->grav['twig']->twig()->addFunction(new TwigFunction('rana_module', [$this, 'module']));
    }

    /** The text of a module: its heading, a second heading right below it, and everything else */
    public function module(string $html): array
    {
        $html = trim($html);
        $module = ['title' => '', 'line' => '', 'text' => $html];
        if (preg_match('~^<h([12])\b[^>]*>(.*?)</h\1>\s*(?:<h([23])\b[^>]*>(.*?)</h\3>)?~is', $html, $found)) {
            // A heading is bold anyway
            $plain = static function (string $text): string { return trim(preg_replace('~</?(?:strong|b)\b[^>]*>~i', '', $text)); };
            $module = ['title' => $plain($found[2]), 'line' => $plain($found[4] ?? ''), 'text' => trim(substr($html, strlen($found[0])))];
        }

        return $module;
    }

    /** The text of the start page as title, photo and sections. Pictures of the page come with their file */
    public function start(PageInterface $page): array
    {
        static $start = [];
        if (!isset($start[$page->path()])) {
            $own = (array)$page->header();
            $read = Start::read((string)$page->content(), !empty($own['header_image']), !empty($own['header_text']));
            // A photo that was uploaded to the page and is not in the text is the big photo. Nobody has to choose it
            if (!$read['photo'] && empty($own['header_image'])) {
                foreach ($page->media()->images() as $name => $file) {
                    if (strpos($page->rawMarkdown(), $name) === false && strpos($page->rawMarkdown(), rawurlencode($name)) === false) {
                        $read['photo'] = ['html' => '', 'src' => $name, 'alt' => (string)($own['header_alt'] ?? '')];
                        break;
                    }
                }
            }
            $start[$page->path()] = $this->withFiles($read, $page->media());
        }

        return $start[$page->path()];
    }

    private function withFiles(array $part, $media): array
    {
        foreach ($part as $key => $value) {
            if (!is_array($value)) {
                continue;
            }
            if ($key === 'photo') {
                $file = $media[rawurldecode(basename((string)parse_url($value['src'], PHP_URL_PATH)))] ?? null;
                $part[$key]['medium'] = $file && $file->get('type') === 'image' ? $file : null;
            } else {
                $part[$key] = $this->withFiles($value, $media);
            }
        }

        return $part;
    }

    public function onTwigSiteVariables()
    {
        if ($this->isAdmin()) {
            return;
        }
        if ($this->config->get('theme.look', 'pond') === 'classic') {
            $colour = $this->config->get('theme.palette') === 'own' ? Colours::read($this->config->get('theme.own_color')) : '';
            $this->grav['twig']->twig_vars['rana'] = ['colours' => $colour === '' ? '' : Colours::classic($colour)];
            return;
        }

        $page = $this->grav['page'] ?? null;
        if (!$page instanceof PageInterface) {
            return;
        }

        $pages = $this->grav['pages'];
        $top = $pages->root();

        // A mini site has its own home, settings and chapter order.
        $chain = [];
        $mini = null;
        for ($p = $page; $p instanceof PageInterface && $p->path() !== $top->path(); $p = $p->parent()) {
            if ($this->setting($p, 'mini_site')) {
                $mini = $p;
                break;
            }
            $chain[] = $p;
        }
        $crumbs = array_reverse(array_slice($chain, 1));
        if ($mini) {
            $chain[] = $mini;
        }

        $home = $mini ?: $pages->find('/');
        $start = $mini ?: $top;
        $isHome = $home && $home->path() === $page->path();

        $order = $mini ? [$mini] : [];
        $this->collect($start, $order);
        $previous = $next = null;
        foreach ($order as $i => $entry) {
            if ($entry->path() === $page->path()) {
                $previous = $order[$i - 1] ?? null;
                $next = $order[$i + 1] ?? null;
                break;
            }
        }

        // A home page often has siblings instead of children.
        $tiles = [];
        if ($this->setting($page, 'tiles') ?? ($page->template() !== 'toc-page')) {
            $below = $page->children()->visible();
            if ($isHome && !$below->count()) {
                $below = $start->children()->visible();
            }
            foreach ($below as $child) {
                if ($child->path() !== $page->path() && ($child->routable() || $child->children()->visible()->count())) {
                    $tiles[] = $child;
                }
            }
        }

        $colour = Colours::read($this->config->get('theme.own_color'));
        $palette = $this->nearest($chain, 'palette') ?: $this->config->get('theme.palette', 'pond');
        if ($palette === 'own' && $colour === '') {
            $palette = 'pond';
        }

        $swatches = self::paletteSwatches();
        $chrome = $palette === 'own'
            ? Colours::chromeColors($colour)
            : ['light' => $swatches[$palette]['light'] ?? '#6fb7bd', 'dark' => $swatches[$palette]['dark'] ?? '#082026'];

        $scene = (string)($this->nearest($chain, 'scene') ?: $this->config->get('theme.scene', 'pond'));
        if (!in_array($scene, ['pond', 'water', 'clean'], true)) {
            $scene = 'pond';
        }
        $font = (string)$this->config->get('theme.font', 'friendly');
        if (!in_array($font, ['friendly', 'editorial', 'clean'], true)) {
            $font = 'friendly';
        }

        $isStart = $this->config->get('theme.start_page', true) && $isHome && !$mini && $page->template() === 'default';
        $menu = (string)($this->nearest($chain, 'menu_position') ?: $this->config->get('theme.menu_position', 'auto'));
        if (!in_array($menu, ['top', 'side'], true)) {
            $menu = $this->config->get('theme.desktop_mode')
                ? 'side'
                : (($page->template() === 'shop' || $isStart || $this->isSmall($start)) ? 'top' : 'side');
        }

        $this->grav['twig']->twig_vars['rana'] = [
            'version' => $this->version(),
            'root' => $start,
            'mini' => $mini,
            'home' => $home,
            'is_home' => $isHome,
            'is_start' => $isStart,
            'tiles' => $tiles,
            'timezone' => date_default_timezone_get(),
            'name' => $mini ? $mini->title() : $this->name(),
            'palette' => $palette,
            'scene' => $scene,
            'font' => $font,
            'chrome' => $chrome,
            'colours' => $palette === 'own' ? Colours::css($colour) : '',
            'menu' => $menu,
            'has_nested' => $this->hasNested($start),
            'contact' => (array)($this->nearest($chain, 'contact') ?: ($home ? $this->setting($home, 'contact') : [])),
            'crumbs' => $crumbs,
            'previous' => $previous,
            'next' => $next
        ];
    }

    /** Changes with every change of the stylesheets, so that no browser keeps an old one */
    private function version(): string
    {
        $custom = __DIR__ . '/css/custom.css';

        return dechex(max((int)filemtime(__DIR__ . '/css/pond.css'), is_file($custom) ? (int)filemtime($custom) : 0));
    }

    /** The name of the site. "Grav" is only the name of a site that nobody has given one yet */
    private function name(): string
    {
        $name = trim((string)$this->config->get('site.title'));
        $own = trim(strip_tags((string)$this->config->get('theme.title_in_menu')));

        return $own !== '' && ($name === '' || $name === 'Grav') ? $own : $name;
    }

    /**
     * @return mixed
     */
    private function setting(PageInterface $page, string $name)
    {
        return ((array)$page->header())[$name] ?? null;
    }

    /**
     * @param PageInterface[] $chain
     * @return mixed
     */
    private function nearest(array $chain, string $name)
    {
        foreach ($chain as $page) {
            $value = $this->setting($page, $name);
            if ($value) {
                return $value;
            }
        }

        return null;
    }

    private function isSmall($root): bool
    {
        $pages = $root->children()->visible();
        foreach ($pages as $page) {
            if ($page->children()->visible()->count()) {
                return false;
            }
        }

        return $pages->count() < 7;
    }

    private function hasNested($root): bool
    {
        $pages = $root->children()->visible();
        if ($pages->count() >= 7) {
            return true;
        }
        foreach ($pages as $page) {
            if (!$this->setting($page, 'mini_site') && $page->children()->visible()->count()) {
                return true;
            }
        }

        return false;
    }

    /**
     * All pages below in the order of the menu
     *
     * @param PageInterface $parent
     * @param PageInterface[] $order
     */
    private function collect($parent, array &$order): void
    {
        foreach ($parent->children()->visible() as $child) {
            if ($child->routable() && $child->published()) {
                $order[] = $child;
            }
            if (!$this->setting($child, 'mini_site')) {
                $this->collect($child, $order);
            }
        }
    }
}
