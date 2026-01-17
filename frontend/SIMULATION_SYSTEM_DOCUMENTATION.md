# Simulation System Documentation

## Overview

This document details all formulas, methods, and decisions used in the **Process Simulation** feature of the Model Training page. 

**Important:** The current simulation system is a **UI mockup** using simplified kinetic models. It does NOT use trained ML models or analyze the uploaded dataset. All calculations are based on hardcoded bioprocess equations for demonstration purposes.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    SIMULATION INPUTS                            │
│  (8 user-adjustable parameters via sliders)                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   time ─────────────┐                                           │
│   temperature ──────┤                                           │
│   pH ───────────────┼──► Environmental    ──► Growth Rate       │
│   do2_concentration ┤    Factor Calculation                     │
│   aeration_rate ────┘                                           │
│                                                                 │
│   sugar_feed_rate ──────────────────────► Production Factor     │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                    KINETIC MODELS                               │
│                                                                 │
│   Growth Rate + Time ──► Logistic Growth ──► Biomass (g/L)      │
│                                                                 │
│   Time + Sugar + Biomass ──► Product Formation ──► Penicillin   │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                    DERIVED METRICS                              │
│                                                                 │
│   Penicillin / Time ──────────────────────► Productivity        │
│   Penicillin / Sugar consumed ────────────► Yield (P/S)         │
│   Environmental factors average ──────────► Confidence %        │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Input Parameters

| Parameter | Variable Name | Unit | Min | Max | Default | Step |
|-----------|---------------|------|-----|-----|---------|------|
| Process Time | `time` | hours | 0 | 300 | 150 | 1 |
| Aeration Rate | `aeration_rate` | L/h | 20 | 120 | 65 | 1 |
| Agitator RPM | `agitator_rpm` | RPM | 50 | 150 | 100 | 1 |
| Sugar Feed Rate | `sugar_feed_rate` | L/h | 0 | 150 | 75 | 1 |
| pH | `ph` | - | 4.5 | 7.5 | 6.5 | 0.1 |
| Temperature | `temperature` | °C | 20 | 35 | 25 | 0.5 |
| PAA Flow Rate | `paa_flow` | L/h | 0 | 15 | 5 | 0.1 |
| DO₂ Concentration | `do2_concentration` | % | 0 | 100 | 50 | 1 |

**Note:** `aeration_rate`, `agitator_rpm`, and `paa_flow` are collected but NOT currently used in calculations. They are included for UI completeness and future expansion.

---

## Formula 1: Environmental Factor Calculations

### Purpose
Model how environmental conditions affect microbial growth rate. Deviations from optimal conditions reduce growth.

### Temperature Factor

```javascript
tempFactor = 1 - Math.abs(temperature - 25) * 0.02
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `25` | Optimal temperature | °C - typical for *Penicillium chrysogenum* |
| `0.02` | Sensitivity coefficient | 2% reduction per 1°C deviation |

**Examples:**
- 25°C → `1 - |25-25| * 0.02` = **1.00** (100% optimal)
- 30°C → `1 - |30-25| * 0.02` = **0.90** (90%)
- 20°C → `1 - |20-25| * 0.02` = **0.90** (90%)
- 35°C → `1 - |35-25| * 0.02` = **0.80** (80%)

**Biological basis:** Enzyme activity follows an Arrhenius-like relationship. Simplified here as linear penalty.

---

### pH Factor

```javascript
phFactor = 1 - Math.abs(ph - 6.5) * 0.1
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `6.5` | Optimal pH | Typical for penicillin fermentation |
| `0.1` | Sensitivity coefficient | 10% reduction per 0.1 pH unit deviation |

**Examples:**
- pH 6.5 → `1 - |6.5-6.5| * 0.1` = **1.00** (100%)
- pH 7.0 → `1 - |7.0-6.5| * 0.1` = **0.95** (95%)
- pH 5.5 → `1 - |5.5-6.5| * 0.1` = **0.00** (0% - extreme)

**Biological basis:** pH affects enzyme conformation and membrane transport. Penicillin production is highly pH-sensitive.

---

### Dissolved Oxygen Factor

```javascript
doFactor = do2_concentration / 100
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `100` | Normalization | Converts percentage to 0-1 scale |

**Examples:**
- 100% DO₂ → **1.00**
- 50% DO₂ → **0.50**
- 0% DO₂ → **0.00**

**Biological basis:** Aerobic organisms require oxygen for respiration. Linear relationship is a simplification; real systems show Monod-like saturation kinetics.

---

## Formula 2: Growth Rate Calculation

### Purpose
Combine environmental factors into a single growth rate parameter.

```javascript
growthRate = 0.03 * tempFactor * phFactor * doFactor
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `0.03` | Base specific growth rate | μ_max in h⁻¹ (typical for filamentous fungi) |
| Multiplicative factors | 0-1 each | Combined effect reduces growth rate |

**Examples:**
- Optimal conditions (all factors = 1): `0.03 * 1 * 1 * 1` = **0.03 h⁻¹**
- Suboptimal (factors = 0.9, 0.95, 0.5): `0.03 * 0.9 * 0.95 * 0.5` = **0.0128 h⁻¹**

**Decision rationale:** Multiplicative model assumes factors are independent and limiting. This is a simplification of more complex interaction models.

---

## Formula 3: Biomass Prediction (Logistic Growth)

### Purpose
Model cell growth over time with a carrying capacity (maximum population).

```javascript
predictedBiomass = 20 / (1 + Math.exp(-growthRate * (time - 100)))
```

### The Logistic Equation

General form: `X(t) = K / (1 + exp(-r * (t - t₀)))`

| Parameter | Our Value | Meaning |
|-----------|-----------|---------|
| `K` | 20 | Carrying capacity (max biomass in g/L) |
| `r` | growthRate | Specific growth rate (h⁻¹) |
| `t₀` | 100 | Inflection point (time of fastest growth, in hours) |

### Growth Curve Shape

```
Biomass (g/L)
    20 │                         _______________
       │                      __/
       │                   __/
    10 │                __/        ← Inflection at t=100h
       │             __/
       │          __/
       │       __/
     0 │______/
       └──────────────────────────────────────────
       0        100       200       300    Time (h)
       
       │← Lag →│← Exponential →│← Stationary →│
```

### Phase Descriptions

1. **Lag Phase (0-50h):** Cells adapting, minimal growth
2. **Exponential Phase (50-150h):** Rapid growth, steepest slope at t=100h
3. **Stationary Phase (150h+):** Nutrients depleted, growth plateaus at ~20 g/L

**Decision rationale:** 
- `20 g/L` chosen as typical max biomass for industrial penicillin fermentation
- `100h` inflection point represents mid-fermentation
- Logistic model chosen over exponential because it naturally captures carrying capacity

---

## Formula 4: Penicillin Production

### Purpose
Model secondary metabolite (penicillin) formation, which occurs primarily after growth phase.

```javascript
const productionStart = time > 50 ? time - 50 : 0
const sugarEffect = sugar_feed_rate / 75
const predictedPenicillin = productionStart > 0 
  ? 4 * sugarEffect * (1 - Math.exp(-0.015 * productionStart)) * predictedBiomass / 20
  : 0
```

### Component Breakdown

#### Production Lag (Trophophase → Idiophase)

```javascript
productionStart = time > 50 ? time - 50 : 0
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `50` | Lag duration | Hours before production begins |

**Biological basis:** Penicillin is a secondary metabolite. Cells prioritize growth (trophophase) before producing antibiotics (idiophase). The 50h delay represents this metabolic shift.

---

#### Sugar Feed Effect

```javascript
sugarEffect = sugar_feed_rate / 75
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `75` | Reference feed rate | L/h - normalizes to 1.0 at default |

**Examples:**
- 75 L/h → factor = **1.0**
- 150 L/h → factor = **2.0** (double production potential)
- 37.5 L/h → factor = **0.5** (half production)

**Biological basis:** Carbon source (glucose) is the primary substrate for penicillin biosynthesis. More sugar → more precursor availability.

---

#### Production Kinetics

```javascript
4 * (1 - Math.exp(-0.015 * productionStart))
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `4` | Maximum penicillin | g/L - typical industrial titer |
| `0.015` | Production rate constant | h⁻¹ |

**This is an exponential approach to maximum:**

```
Penicillin (g/L)
     4 │                    _______________
       │                 __/
       │              __/
     2 │           __/
       │        __/
       │     __/
     0 │____/
       └──────────────────────────────────────
       50       150       250       350   Time (h)
       ↑
       Production starts
```

---

#### Biomass Coupling

```javascript
* predictedBiomass / 20
```

**Purpose:** Scale production by available biomass (normalized to 0-1).

**Biological basis:** More cells = more enzyme machinery = more product. This couples growth and production models.

---

### Complete Production Formula

```
P(t) = P_max × sugar_factor × (1 - e^(-k × (t-50))) × (X/X_max)

Where:
- P_max = 4 g/L (maximum penicillin)
- sugar_factor = sugar_feed_rate / 75
- k = 0.015 h⁻¹ (production rate)
- t-50 = time since production started
- X/X_max = biomass fraction (0-1)
```

---

## Formula 5: Derived Metrics

### Productivity

```javascript
productivity = (predictedPenicillin / (time || 1)) * 1000
```

| Component | Meaning |
|-----------|---------|
| `predictedPenicillin / time` | Average production rate (g/L/h) |
| `* 1000` | Convert to mg/L/h for readability |
| `time || 1` | Prevent division by zero |

**Unit:** mg/L/h (milligrams per liter per hour)

---

### Yield (Product/Substrate)

```javascript
yield = predictedPenicillin / (sugar_feed_rate * time / 100 || 1)
```

| Component | Meaning |
|-----------|---------|
| `sugar_feed_rate * time` | Total sugar fed (proportional) |
| `/ 100` | Scaling factor |
| `|| 1` | Prevent division by zero |

**Unit:** g/g (grams penicillin per gram sugar, approximate)

**Note:** This is a rough approximation. Real yield calculations require actual sugar consumption data.

---

### Confidence Score

```javascript
const optimalScore = (tempFactor + phFactor + doFactor) / 3
const confidence = 75 + optimalScore * 20
```

| Component | Value | Meaning |
|-----------|-------|---------|
| `optimalScore` | 0-1 | Average of environmental factors |
| `75` | Base confidence | Minimum confidence % |
| `20` | Confidence range | Additional % from optimal conditions |

**Range:** 75% (worst) to 95% (optimal)

**Note:** This is an arbitrary "confidence" metric for UI purposes. It does NOT represent statistical confidence intervals or model uncertainty.

---

## Hardcoded Constants Summary

| Constant | Value | Unit | Source/Rationale |
|----------|-------|------|------------------|
| Max biomass | 20 | g/L | Typical industrial penicillin fermentation |
| Max penicillin | 4 | g/L | Typical industrial titer |
| Optimal temperature | 25 | °C | *P. chrysogenum* growth optimum |
| Optimal pH | 6.5 | - | Penicillin production optimum |
| Base growth rate | 0.03 | h⁻¹ | Typical fungal μ_max |
| Production rate | 0.015 | h⁻¹ | Estimated from literature |
| Growth inflection | 100 | h | Mid-fermentation point |
| Production lag | 50 | h | Trophophase duration |
| Reference sugar feed | 75 | L/h | Normalization value |

---

## Limitations & Future Improvements

### Current Limitations

1. **No data connection:** Formulas don't use uploaded dataset
2. **Hardcoded parameters:** All constants are fixed, not learned
3. **Simplified kinetics:** Real systems have more complex interactions
4. **No uncertainty:** Single point predictions, no confidence intervals
5. **Unused inputs:** `aeration_rate`, `agitator_rpm`, `paa_flow` not in calculations
6. **Linear assumptions:** Many real relationships are non-linear

### Future Improvements (When ML Backend Connected)

1. **Train on actual data:** Learn parameters from uploaded dataset
2. **Model selection matters:** Different models for different predictions
3. **Feature importance:** Show which inputs most affect outputs
4. **Uncertainty quantification:** Prediction intervals, not just point estimates
5. **Validation:** Compare predictions to held-out test data
6. **Optimization:** Find optimal input combinations for target output

---

## Code Location

All simulation logic is in:
```
frontend/src/pages/ModelPage.jsx
```

Function: `handleSimulate()` (lines ~207-240)

---

## References

1. Logistic Growth Model: Verhulst, P.F. (1838)
2. Penicillin Fermentation Kinetics: Bajpai & Reuss (1980)
3. Luedeking-Piret Model: Luedeking & Piret (1959)
4. *Penicillium chrysogenum* physiology: Nielsen (1997)

---

*Document generated for Lemnisca Bioprocess Intelligence Platform*
*Last updated: January 2026*
