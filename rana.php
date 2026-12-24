<?php
namespace Grav\Theme;

use Grav\Common\Data\Data;
use Grav\Common\Page\Interfaces\PageInterface;
use Grav\Common\Theme;
use Grav\Common\Yaml;
use Grav\Theme\Rana\Colours;
use Grav\Theme\Rana\Setup;
use Grav\Theme\Rana\Start;
use RocketTheme\Toolbox\Event\Event;
use Twig\TwigFunction;

require_once __DIR__ . '/classes/Colours.php';
require_once __DIR__ . '/classes/Setup.php';
require_once __DIR__ . '/classes/Start.php';

class Rana extends Theme
{
    public static function getSubscribedEvents()
    {
        return [
            'onThemeInitialized' => ['onThemeInitialized', 100],
            'onAdminSave' => ['onAdminSave', 0],
            'onTwigInitialized' => ['onTwigInitialized', 0],
            'onTwigSiteVariables' => ['onTwigSiteVariables', 0]
        ];
    }

    /** In-place upgrades from v1 have a saved config without a `look` key: keep them on Classic. */
    public function onThemeInitialized()
    {
        $file = $this->grav['locator']->findResource('config://themes/rana.yaml', true, false);
        if ($file && is_file($file)) {
            $raw = Yaml::parse((string)file_get_contents($file));
            if (is_array($raw) && !array_key_exists('look', $raw)) {
                $this->config->set('themes.rana.look', 'classic');
                $this->config->set('theme.look', 'classic');
            }
        }
    }

    /** Somebody saves the settings of this theme in the admin */
    public function onAdminSave(Event $event)
    {
        $object = $event['object'];
        $file = $object instanceof Data ? $object->file() : null;
        if ($file && substr(str_replace('\\', '/', $file->filename()), -17) === '/themes/rana.yaml') {
            Setup::save($object, 'rana');
        }
    }

    public function onTwigInitialized()
    {
        $this->grav['twig']->twig()->addFunction(new TwigFunction('rana_start', [$this, 'start']));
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
        if ($this->isAdmin() || $this->config->get('theme.look', 'pond') === 'classic') {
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

        $this->grav['twig']->twig_vars['rana'] = [
            'root' => $start,
            'mini' => $mini,
            'home' => $home,
            'is_home' => $isHome,
            'is_start' => $this->config->get('theme.start_page', true) && $isHome && !$mini && $page->template() === 'default',
            'tiles' => $tiles,
            'timezone' => date_default_timezone_get(),
            'name' => $mini ? $mini->title() : $this->name(),
            'palette' => $palette,
            'colours' => $palette === 'own' ? Colours::css($colour) : '',
            'menu' => $this->nearest($chain, 'menu_position') ?: ($this->config->get('theme.desktop_mode') || ($page->template() !== 'shop' && !$this->isSmall($start)) ? 'side' : 'top'),
            'contact' => (array)($this->nearest($chain, 'contact') ?: ($home ? $this->setting($home, 'contact') : [])),
            'crumbs' => $crumbs,
            'previous' => $previous,
            'next' => $next
        ];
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
