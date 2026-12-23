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

    /**
     * What the "Pond" look needs to know about the current page: name of the site, menu, colours, contact, neighbours
     */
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

        // The page itself, its parent, the parent of the parent ...
        $chain = [];
        for ($p = $page; $p instanceof PageInterface && $p->path() !== $top->path() && count($chain) < 30; $p = $p->parent()) {
            $chain[] = $p;
        }

        // A page with "mini_site: true" is a site of its own, with its own name and menu
        $mini = null;
        foreach ($chain as $p) {
            if ($this->setting($p, 'mini_site')) {
                $mini = $p;
                break;
            }
        }

        $home = $mini;
        foreach ($mini ? [] : $top->children() as $child) {
            if ($child->home()) {
                $home = $child;
                break;
            }
        }
        $start = $mini ?: $top;

        $order = $mini ? [$mini] : [];
        $this->collect($start, $order);
        $position = null;
        foreach ($order as $i => $entry) {
            if ($entry->path() === $page->path()) {
                $position = $i;
                break;
            }
        }

        $crumbs = [];
        foreach (array_slice($chain, 1) as $p) {
            if ($mini && $p->path() === $mini->path()) {
                break;
            }
            array_unshift($crumbs, $p);
        }

        $this->grav['twig']->twig_vars['rana'] = [
            'root' => $start,
            'mini' => $mini,
            'home' => $home,
            'is_home' => $home && $home->path() === $page->path(),
            'name' => $mini ? $mini->title() : $this->config->get('site.title'),
            'palette' => $this->nearest($chain, 'palette') ?: $this->config->get('theme.palette', 'pond'),
            'menu' => $this->nearest($chain, 'menu_position') ?: ($this->config->get('theme.desktop_mode') ? 'side' : 'top'),
            'contact' => (array)($this->nearest($chain, 'contact') ?: ($home ? $this->setting($home, 'contact') : [])),
            'crumbs' => $crumbs,
            'previous' => $position !== null ? ($order[$position - 1] ?? null) : null,
            'next' => $position !== null ? ($order[$position + 1] ?? null) : null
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
            if ($this->setting($page, 'mini_site')) {
                return null;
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
