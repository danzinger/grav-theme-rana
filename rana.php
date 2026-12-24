<?php
namespace Grav\Theme;

use Grav\Common\Page\Interfaces\PageInterface;
use Grav\Common\Theme;

class Rana extends Theme
{
    public static function getSubscribedEvents()
    {
        return [
            'onTwigSiteVariables' => ['onTwigSiteVariables', 0]
        ];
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

        $this->grav['twig']->twig_vars['rana'] = [
            'root' => $start,
            'mini' => $mini,
            'home' => $home,
            'is_home' => $isHome,
            'tiles' => $tiles,
            'timezone' => date_default_timezone_get(),
            'name' => $mini ? $mini->title() : $this->config->get('site.title'),
            'palette' => $this->nearest($chain, 'palette') ?: $this->config->get('theme.palette', 'pond'),
            'menu' => $this->nearest($chain, 'menu_position') ?: ($this->config->get('theme.desktop_mode') ? 'side' : 'top'),
            'contact' => (array)($this->nearest($chain, 'contact') ?: ($home ? $this->setting($home, 'contact') : [])),
            'crumbs' => $crumbs,
            'previous' => $previous,
            'next' => $next
        ];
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
