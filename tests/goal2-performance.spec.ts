import { expect, test } from '@playwright/test';

function report() {
  return {
    viewports: {
      desktop: {
        performance: {
          moving: { samples: 120, p95Ms: 16.7 },
          trips: Array.from({ length: 10 }, () => ({ textures: 7 })),
          idleFrames: 0,
          idleTextureGrowth: 0,
        },
        captures: {
          '1x': {
            poses: [
              {
                name: 'maiten-crossing',
                checkpoint: 'chapter-5',
                position: [701, 27, 241],
                target: [701, 5, 233],
                frame: { draws: 18 },
              },
            ],
          },
        },
      },
    },
  };
}

const captureScript = new URL('../scripts/goal2-capture.mjs', import.meta.url).href;
const inspectEvidence: (after: ReturnType<typeof report>, before: ReturnType<typeof report>) => string[] = (
  await import(captureScript)
).inspectEvidence;

test('Goal 2 accepts matching poses and stable live textures', () => {
  expect(inspectEvidence(report(), report())).toEqual([]);
});

test('Goal 2 attributes a wrong checkpoint to its camera pose', () => {
  const after = report();
  after.viewports.desktop.captures['1x'].poses[0].checkpoint = 'chapter-4';
  expect(inspectEvidence(after, report())).toEqual(['desktop/1x/maiten-crossing: checkpoint mismatch']);
});

test('Goal 2 reports a simulated retained texture after ten journeys', () => {
  const after = report();
  after.viewports.desktop.performance.trips[9].textures++;
  expect(inspectEvidence(after, report())).toEqual(['desktop: live textures grew over the final five trips']);
});

test('Goal 2 flags a moving p95 regression over ten percent', () => {
  const after = report();
  after.viewports.desktop.performance.moving.p95Ms = 19;
  expect(inspectEvidence(after, report())).toEqual(['desktop: moving p95 grew from 16.7 ms to 19 ms']);
});
