// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (c) 2026 Oliver Gardiner

export class SweepSimulator {
  #load;
  #simulation;

  constructor(load = () => import('./vendor/eecircuit-engine.mjs')) {
    this.#load = load;
  }

  async run(deck) {
    if (!this.#simulation) {
      const { Simulation } = await this.#load();
      const simulation = new Simulation();
      await simulation.start();
      this.#simulation = simulation;
    }
    this.#simulation.setNetList(deck);
    const result = await this.#simulation.runSim();
    const errors = this.#simulation.getError().filter(message => /error:|fatal/i.test(message));
    if (errors.length) throw new Error(errors.join('\n'));

    const frequencies = result.data.find(vector => vector.name === 'frequency')?.values;
    const voltages = result.data.find(vector => vector.name.toLowerCase() === 'v(3)')?.values;
    if (result.dataType !== 'complex' || frequencies?.length !== 161 || voltages?.length !== 161) {
      throw new Error('The simulator returned an incomplete AC sweep.');
    }

    return frequencies.map(({ real: hz }, index) => {
      const { real, img } = voltages[index];
      if (!(hz > 0) || ![hz, real, img].every(Number.isFinite)) {
        throw new Error('The simulator returned an invalid AC sample.');
      }
      return { hz, real, img };
    });
  }
}
