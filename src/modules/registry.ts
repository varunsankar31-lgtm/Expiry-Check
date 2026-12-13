import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import SplashModule from './splash/SplashModule';
import HomeModule from './home/HomeModule';
import type { ScreenId } from '../types';

type LazyScreenId = Exclude<ScreenId, 'splash' | 'home'>;
type ModuleLoader = () => Promise<{ default: ComponentType }>;

const MODULE_LOADERS: Record<LazyScreenId, ModuleLoader> = {
  disclaimer: () => import('./disclaimer/DisclaimerModule'),
  exited: () => import('./exited/ExitedModule'),
  scanner: () => import('./scanner/ScannerModule'),
  library: () => import('./library/LibraryModule'),
  settings: () => import('./settings/SettingsModule'),
  qa: () => import('./qa/QAModule'),
};

const prefetched = new Set<ScreenId>(['splash', 'home']);

/**
 * Code-split screen module registry.
 * Splash and Home stay eager so launch-to-Home is guaranteed 0ms flicker-free.
 * Every feature screen (Scanner, Library, Settings, Q&A) is isolated in its own
 * chunk and prefetched quietly during Splash / hover.
 */
export const SCREEN_MODULES: Record<
  ScreenId,
  ComponentType | LazyExoticComponent<ComponentType>
> = {
  splash: SplashModule,
  home: HomeModule,
  disclaimer: lazy(MODULE_LOADERS.disclaimer),
  exited: lazy(MODULE_LOADERS.exited),
  scanner: lazy(MODULE_LOADERS.scanner),
  library: lazy(MODULE_LOADERS.library),
  settings: lazy(MODULE_LOADERS.settings),
  qa: lazy(MODULE_LOADERS.qa),
};

export function prefetchScreenModule(id: ScreenId): void {
  if (id === 'splash' || id === 'home' || prefetched.has(id)) return;
  prefetched.add(id);
  void MODULE_LOADERS[id]().catch(() => {
    prefetched.delete(id);
  });
}

export function prefetchCoreModules(): void {
  const targets: LazyScreenId[] = [
    'disclaimer',
    'scanner',
    'library',
    'settings',
    'qa',
  ];
  targets.forEach((id) => prefetchScreenModule(id));
}
