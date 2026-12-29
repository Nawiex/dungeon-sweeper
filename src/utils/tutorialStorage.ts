const STORAGE_KEY = 'dungeon_sweeper_tutorial_floor_dismissed_v1';

export function isTutorialFloorDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setTutorialFloorDismissed(dismissed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, dismissed ? 'true' : 'false');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
