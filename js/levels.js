/**
 * Level definitions for G0923: Fresco Thermophile.
 * Tile types:
 *  'E' = Cooling Ember (heat source)
 *  'D' = Auxiliary Door (target)
 *  'S' = Straight conduit
 *  'C' = Corner conduit
 *  'T' = T-Junction conduit
 *  'X' = Cross conduit
 *  '.' = Stone / non-conductive plaster block
 */
(function (global) {
  'use strict';

  global.FRESCO_LEVELS = [
    {
      id: 1,
      name: "Apprentice's Scaffold",
      subtitle: 'Guided Starter Stage',
      description: 'Practice routing plaster-mosaic thermopiles from a cooling ember to an auxiliary door while keeping the crystal centered.',
      hint: 'Tap mosaic tiles to connect the glowing Ember (left) to the Auxiliary Door (right). Keep the crystal in the Golden Zone!',
      cols: 5,
      rows: 3,
      limeDuration: 95,
      emberCoolRate: 2.2,
      doorTargetHeat: 100,
      heatFlowRate: 22,
      beamGravity: 260,
      beamMaxAngle: 0.42,
      plasterInterval: 0,
      steamInterval: 0,
      calcifyInterval: 0,
      pendulumEnabled: false,
      orbInterval: 9,
      // Guaranteed solvable: row 1 is straight/corner bridge from E(0,1) to D(4,1)
      layout: [
        ['.', 'C', 'S', 'C', '.'],
        ['E', 'T', 'S', 'T', 'D'],
        ['.', 'C', 'S', 'C', '.']
      ],
      initialRotations: [
        [0, 1, 0, 2, 0],
        [0, 0, 0, 2, 0],
        [0, 0, 1, 3, 0]
      ]
    },
    {
      id: 2,
      name: 'Twin-Lane Vault',
      subtitle: 'Dual-Target Challenge',
      description: 'Power two auxiliary doors across split scaffold lanes while dodging falling plaster chunks under tighter timing.',
      hint: 'Route both Embers to both Doors! Tap a cooling Ember to rekindle it, and tilt away from falling plaster chunks.',
      cols: 5,
      rows: 4,
      limeDuration: 82,
      emberCoolRate: 3.4,
      doorTargetHeat: 115,
      heatFlowRate: 21,
      beamGravity: 320,
      beamMaxAngle: 0.46,
      plasterInterval: 4.5,
      steamInterval: 0,
      calcifyInterval: 0,
      pendulumEnabled: false,
      orbInterval: 8.5,
      layout: [
        ['E', 'S', 'T', 'S', 'D'],
        ['.', '.', 'S', '.', '.'],
        ['.', '.', 'S', '.', '.'],
        ['E', 'S', 'T', 'S', 'D']
      ],
      initialRotations: [
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
        [0, 0, 1, 0, 0],
        [0, 0, 3, 0, 0]
      ]
    },
    {
      id: 3,
      name: 'Cross-Vault Junction',
      subtitle: 'Calcifying Plaster & Drafts',
      description: 'Shared cross-vault thermopiles with calcifying lime crust and lateral steam drafts pushing the crystal.',
      hint: 'Lime crust locks tiles—tap crusted tiles twice to chip them clean! Watch for lateral steam drafts.',
      cols: 6,
      rows: 4,
      limeDuration: 76,
      emberCoolRate: 4.0,
      doorTargetHeat: 130,
      heatFlowRate: 22,
      beamGravity: 360,
      beamMaxAngle: 0.48,
      plasterInterval: 3.8,
      steamInterval: 7.5,
      calcifyInterval: 11,
      pendulumEnabled: false,
      orbInterval: 8,
      layout: [
        ['.', 'C', 'S', 'T', 'S', 'D'],
        ['E', 'T', 'X', 'T', 'C', '.'],
        ['E', 'T', 'X', 'T', 'C', '.'],
        ['.', 'C', 'S', 'T', 'S', 'D']
      ],
      initialRotations: [
        [0, 2, 0, 1, 0, 0],
        [0, 1, 0, 3, 2, 0],
        [0, 0, 0, 2, 1, 0],
        [0, 3, 0, 0, 1, 0]
      ]
    },
    {
      id: 4,
      name: 'Great Ocular Scaffold',
      subtitle: 'Three-Door Triangulation',
      description: 'Three cooling embers feed three auxiliary doors while a heavy bronze plumb-bob swings above the tilting beam.',
      hint: 'Power all 3 Auxiliary Doors! Time your beam tilts around the swinging plumb-bob.',
      cols: 6,
      rows: 4,
      limeDuration: 72,
      emberCoolRate: 4.6,
      doorTargetHeat: 135,
      heatFlowRate: 23,
      beamGravity: 400,
      beamMaxAngle: 0.5,
      plasterInterval: 3.3,
      steamInterval: 6.5,
      calcifyInterval: 9.5,
      pendulumEnabled: true,
      orbInterval: 7.5,
      layout: [
        ['E', 'S', 'T', 'S', 'T', 'D'],
        ['.', '.', 'S', '.', 'S', '.'],
        ['E', 'T', 'X', 'T', 'T', 'D'],
        ['.', 'C', 'E', 'C', 'S', 'D']
      ],
      initialRotations: [
        [0, 0, 1, 0, 1, 0],
        [0, 0, 1, 0, 1, 0],
        [0, 2, 0, 1, 3, 0],
        [0, 1, 0, 2, 0, 0]
      ]
    },
    {
      id: 5,
      name: 'Cupola Masterpiece',
      subtitle: 'Final Dome Finale',
      description: 'Master the complete plaster-mosaic thermopile under rapid lime drying, falling plaster, steam gusts, and the cupola plumb-bob.',
      hint: 'Final Stage! Keep embers hot, chip calcified tiles fast, and ride the Golden Zone to finish the dome.',
      cols: 6,
      rows: 4,
      limeDuration: 66,
      emberCoolRate: 5.2,
      doorTargetHeat: 150,
      heatFlowRate: 24,
      beamGravity: 430,
      beamMaxAngle: 0.52,
      plasterInterval: 2.8,
      steamInterval: 5.5,
      calcifyInterval: 8,
      pendulumEnabled: true,
      orbInterval: 7,
      layout: [
        ['E', 'T', 'S', 'T', 'S', 'D'],
        ['.', 'S', 'C', 'X', 'T', 'D'],
        ['E', 'X', 'T', 'X', 'S', '.'],
        ['.', 'C', 'E', 'T', 'S', 'D']
      ],
      initialRotations: [
        [0, 2, 0, 1, 1, 0],
        [0, 1, 2, 0, 2, 0],
        [0, 0, 3, 0, 0, 0],
        [0, 2, 0, 1, 0, 0]
      ]
    }
  ];
})(window);
