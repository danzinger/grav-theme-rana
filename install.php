<?php
/**
 * Grav reads this file when it installs or updates the theme, just before it copies the new files.
 *
 * Rana 2 comes with a new look. A site that already uses Rana 1 keeps the look it has: this writes "look: classic"
 * into its settings (user/config/themes/rana.yaml), together with the former default texts. A new site
 * gets the new look. A site on Rana 2.0 or 2.1 keeps its start page. All of it can be changed in the theme settings.
 */

use Grav\Common\Grav;
use Grav\Common\Yaml;

(static function () {
    try {
        $locator = Grav::instance()['locator'];
        $installed = $locator->findResource('themes://rana', true);
        if (!$installed || realpath($installed) === realpath(__DIR__) || !is_file($installed . '/blueprints.yaml')) {
            return;
        }

        $version = Yaml::parse(file_get_contents($installed . '/blueprints.yaml'))['version'] ?? '2.0.0';
        if (version_compare((string)$version, '2.4.1', '>=')) {
            return;
        }

        $file = $locator->findResource('user://config', true) . '/themes/rana.yaml';
        $settings = is_file($file) ? (array)Yaml::parse(file_get_contents($file)) : [];

        // Rana 2.2.1 to 2.4.0 showed every site without a saved look as Classic. It stays that way, unless the settings
        // are from Rana 2: then somebody chose the new look and lost it
        if (version_compare((string)$version, '2.2.0', '>=')) {
            $new = ['look', 'palette', 'own_color', 'start_page', 'add_page', 'add_page_start', 'menu_position', 'scheme', 'scene', 'font', 'use_accent', 'accent'];
            if ($settings && version_compare((string)$version, '2.2.0', '>') && !array_intersect_key($settings, array_flip($new))) {
                file_put_contents($file, Yaml::dump(['look' => 'classic'] + $settings));
            }
            return;
        }

        if (version_compare((string)$version, '2.0.0', '<') && !isset($settings['look'])) {
            $settings['look'] = 'classic';
            // Texts that came from the old default settings stay as well
            $before = is_file($installed . '/rana.yaml') ? (array)Yaml::parse(file_get_contents($installed . '/rana.yaml')) : [];
            foreach (['title_in_menu', 'footer_text', 'placeholder'] as $name) {
                if (!array_key_exists($name, $settings) && isset($before[$name])) {
                    $settings[$name] = $before[$name];
                }
            }
        }
        $settings += ['look' => 'pond', 'start_page' => false];

        if (!is_dir(dirname($file))) {
            mkdir(dirname($file), 0775, true);
        }
        file_put_contents($file, Yaml::dump($settings));
    } catch (\Throwable $e) {
        // Never stop an update because of the look
    }
})();
