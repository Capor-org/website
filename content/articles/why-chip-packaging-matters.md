---
title: Why chip packaging matters: an introduction to OSAT
author: Editorial Team
affiliation: Centre for Advanced Chip Packaging & OSAT Research
date: 2026-12-28
type: Explainer
tags: [Advanced packaging, Skills & industry]
summary: A chip is not a product until it is packaged and tested. This explainer covers what OSATs do, the main package families, and why packaging has become central to chip performance.
reviewed: no
---

## A chip is not finished at the fab

A wafer leaving a fab holds hundreds or thousands of identical dies. Each die is a working circuit, but it cannot yet be soldered to a circuit board, protected from moisture, or cooled. Turning a die into a part that a customer can use is the job of **assembly and test**, and companies that do this for others are called **OSATs**: outsourced semiconductor assembly and test providers.

A typical OSAT flow looks like this:

1. **Wafer probe**: test each die on the wafer and mark the bad ones.
2. **Back-grind and dicing**: thin the wafer and cut it into individual dies.
3. **Die attach**: fix each good die onto a lead frame or substrate.
4. **Interconnect**: connect the die to the package, with fine gold or copper wires (wire bonding) or with solder bumps (flip chip).
5. **Moulding**: encapsulate the die in a protective compound.
6. **Finishing**: plate, mark and singulate the packages.
7. **Final test**: test every packaged part electrically, often at hot and cold temperatures.

## The main package families

| Family | How the die connects | Typical uses |
|---|---|---|
| Lead-frame packages (SOIC, QFN, SOD, SOT) | Wire bonds to a metal lead frame | Power, analog, discrete and automotive parts |
| Ball grid array (BGA) | Wire bonds or flip chip onto a laminate substrate | Processors, memory, networking |
| Wafer-level packages (WLCSP, fan-out) | Redistribution layers built on the wafer | Mobile, wearables, RF |
| 2.5D and 3D packages | Silicon interposers, through-silicon vias, die stacking | AI accelerators, high-bandwidth memory |

Lead-frame packages still ship in the largest volumes. Advanced packages grow fastest, because they let designers put several dies, or "chiplets", side by side or on top of each other.

## Why packaging now drives performance

For decades, most of the gains in chips came from shrinking transistors. That is now slower and much more expensive. Packaging has become one of the main levers left:

- **Chiplets** let a company combine dies made on different processes in one package, instead of building one very large, expensive die.
- **Shorter interconnects** between memory and logic, as in high-bandwidth memory stacks, cut power and raise bandwidth.
- **Thermal design** in the package decides how much power a chip can use before it overheats.

This is why governments and companies around the world are investing in advanced packaging alongside fabs.

## Test and reliability: proving the part will last

A packaged chip must be shown to survive years of use. Reliability tests stress parts with heat, humidity, temperature swings and electrical bias, following standards from JEDEC and, for cars, the Automotive Electronics Council (AEC-Q100). Failure analysis then finds the cause of any part that fails.

Without access to this kind of testing close to home, a startup can wait months for results from labs abroad. A shared, accredited lab shortens every design cycle.

## What this means for India

India has a strong base of chip designers. As fabs and OSATs come up across the country, the industry needs engineers who understand assembly, test and reliability, and startups need affordable places to qualify their products. That is the gap this Centre is set up to fill.

*Want to go deeper on a topic in this article? [Write for us](../research.html#contribute).*
