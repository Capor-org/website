---
title: JEDEC reliability testing explained: HTOL, temperature cycling, HAST and MSL
author: Editorial Team
affiliation: Centre for Advanced Chip Packaging & OSAT Research
date: 2026-12-20
type: Explainer
tags: [Reliability, Test]
summary: The core JEDEC stress tests that a packaged chip must pass before customers will buy it: what each one does, the failure mechanisms it reveals, and how a qualification plan fits together.
reviewed: no
---

## Why we stress chips on purpose

Customers expect a chip to work for many years in their product. Nobody can wait ten years to find out, so reliability engineers **accelerate** the stresses a part will see in the field: higher temperature, more humidity, faster temperature swings, and electrical bias. If a sample of parts survives these tests without failures, we gain confidence that the population will survive normal use.

The tests are defined by **JEDEC**, the standards body for the semiconductor industry. A set of these tests run together is called a **qualification**.

## The core tests

| Test | What it does | What it reveals |
|---|---|---|
| HTOL (JESD22-A108) | Runs parts under bias at high temperature, typically 125 °C, for about 1,000 hours | Wear-out and defects in the die and its metal layers |
| Temperature cycling (JESD22-A104) | Swings parts between cold and hot, for example −55 °C to 125 °C, for hundreds to thousands of cycles | Fatigue of solder joints, wire bonds and die attach; cracks and delamination |
| HAST (JESD22-A110) | Applies bias at high temperature and humidity under pressure, for example 130 °C and 85% RH | Corrosion and moisture paths into the package |
| Unbiased HAST / autoclave (JESD22-A118 / A102) | Humidity and pressure without bias | Moisture ingress and package integrity |
| High-temperature storage (JESD22-A103) | Stores parts at high temperature without bias | Intermetallic growth at wire bonds |
| MSL classification (J-STD-020) | Soaks parts in humidity, then runs them through solder reflow | How long parts may sit out of a dry pack before they crack in reflow ("popcorning") |

## Preconditioning: the step people forget

Before temperature cycling, HAST and similar tests, parts are usually **preconditioned** (JESD22-A113): baked, soaked in humidity to their MSL level, and passed through reflow three times. This copies what happens when a customer solders the part to a board. Skipping it can make a weak package look strong.

## How a qualification plan fits together

A typical plan for a new package:

1. Agree the **mission profile**: where the part will be used, at what temperature and for how long.
2. Choose tests and conditions from JEDEC (JESD47 is a useful guide) or AEC-Q100 for automotive.
3. Build parts from **three lots** where possible, with a standard sample size per test (77 parts per lot is common).
4. Run **electrical tests before and after** each stress, at the agreed temperatures.
5. Investigate every failure with **failure analysis**: X-ray, acoustic microscopy, decapsulation and cross-sections.

Zero failures in the agreed sample gives a statistical confidence that the failure rate is below a target level.

## From test to insight

Reliability testing is only as useful as the analysis behind it. A failed part tells you about a weak point in the design, material or process, and fixing it early saves a recall later. That is why the Centre pairs its reliability chambers with a full failure-analysis lab.

*Do you have qualification or failure-analysis results to share? [Write for us](../research.html#contribute).*
