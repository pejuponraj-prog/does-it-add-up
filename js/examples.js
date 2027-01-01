// Licensed under the Apache License, Version 2.0. See LICENSE.
// Made-up calculations to try the page with.
export const EXAMPLES = [
  {
    id: "marquee",
    title: "Marquee quote",
    note: "A quote a chatbot could write. Two digits are swapped.",
    text: `# Quote for a garden party, prices in pounds
Guests = 120
Guests per table = 8
Tables = Guests / Guests per table -> 15
Marquee = £1,450.00
Table hire = Tables * 12.50 -> £187.50
Chair hire = Guests * 2.75 -> £303.00
Hire total = Marquee + Table hire + Chair hire -> £1,940.50
Discount = Hire total * 10% -> £194.05
Subtotal = Hire total - Discount -> £1,746.45
VAT = Subtotal * 20% -> £349.29
Total = Subtotal + VAT -> £2,095.74
Deposit = Total * 25% -> £523.94
Balance = Total - Deposit -> £1,571.80`,
  },
  {
    id: "trip",
    title: "School trip budget",
    note: "This one adds up. Change a number to see what moves.",
    text: `# Museum trip for one class
Pupils = 28
Adults = 4
Pupil ticket = £6.50
Adult ticket = £9.00
Tickets = Pupils * Pupil ticket + Adults * Adult ticket -> £218.00
Coach = £340.00
Packed lunch = £3.20
Lunches = Pupils * Packed lunch -> £89.60
Total cost = Tickets + Coach + Lunches -> £647.60
School fund = £150.00
Left to pay = Total cost - School fund -> £497.60
Cost per pupil = Left to pay / Pupils -> £17.77`,
  },
  {
    id: "pump",
    title: "Pump size",
    note: "From an engineering note. One sum lost a metre.",
    text: `# Cooling water pump
Heat to remove = 850            # kW
Specific heat = 4.18            # kJ/kg K
Temperature rise = 8            # K
Mass flow = Heat to remove / (Specific heat * Temperature rise) -> 25.42   # kg/s
Density = 996                   # kg/m3
Volume flow = Mass flow / Density -> 0.02552   # m3/s
Static head = 14.0              # m
Friction loss = 6.3             # m
Fittings loss = 2.9             # m
Total head = Static head + Friction loss + Fittings loss -> 22.3   # m
Hydraulic power = Density * 9.81 * Volume flow * Total head / 1000 -> 5.56   # kW
Efficiency = 72%
Shaft power = Hydraulic power / Efficiency -> 7.72   # kW
Motor power = Shaft power * 1.15 -> 8.88   # kW`,
  },
  {
    id: "contract",
    title: "Building contract",
    note: "49 numbers, from the drawings to three monthly payments. Two digits are swapped in one volume of concrete.",
    text: `# Warehouse extension: measured work, prices and three monthly payments
# 1. Measured from the drawings, in metres
Trench length = 64.00
Trench width = 0.60
Trench depth = 1.10
Strip concrete depth = 0.45
Pads = 8
Pad side = 1.20
Pad depth = 0.60
Slab length = 22.50
Slab width = 14.40
Slab thickness = 0.175
Trench dig = Trench length * Trench width * Trench depth -> 42.24 # m3
Pad dig = Pads * Pad side ^ 2 * Pad depth -> 6.91 # m3
Total dig = Trench dig + Pad dig -> 49.15 # m3
Soil taken away = Total dig * 1.30 -> 63.90 # m3, loose soil takes 30% more room
Strip concrete = Trench length * Trench width * Strip concrete depth -> 17.28 # m3
Foundation concrete = Strip concrete + Pad dig -> 24.19 # m3, pads are filled to the top
Slab area = Slab length * Slab width -> 324.00 # m2
Slab concrete = Slab area * Slab thickness -> 65.70 # m3
# 2. Prices
Dig price = £38.50 # per m3
Soil price = £31.00 # per m3
Concrete price = £182.00 # per m3
Steel bar price = £166.50 # per m3 of concrete
Mesh and finish price = £21.40 # per m2
Frame weight = 11.40 # tonnes
Frame price = £2,950.00 # per tonne
Site weeks = 12
Site cost per week = £1,450.00
Groundworks = Total dig * Dig price + Soil taken away * Soil price -> £3,873.18
Foundations = Foundation concrete * (Concrete price + Steel bar price) -> £8,430.22
Floor slab = Slab concrete * Concrete price + Slab area * Mesh and finish price -> £18,891.00
Steel frame = Frame weight * Frame price -> £33,630.00
Site running = Site weeks * Site cost per week -> £17,400.00
Contract sum = Groundworks + Foundations + Floor slab + Steel frame + Site running -> £82,224.40
# 3. Payments: work done so far, less 5% kept back, less what was paid before
Kept back = 5%
VAT rate = 20%
Work to month 1 = Groundworks + Foundations * 40% + Site running * 25% -> £11,595.27
Certificate 1 = Work to month 1 * (1 - Kept back) -> £11,015.51
VAT 1 = Certificate 1 * VAT rate -> £2,203.10
Payment 1 = Certificate 1 + VAT 1 -> £13,218.61
Work to month 2 = Groundworks + Foundations + Floor slab * 50% + Site running * 50% -> £30,448.90
Certificate 2 = Work to month 2 * (1 - Kept back) - Certificate 1 -> £17,910.95
VAT 2 = Certificate 2 * VAT rate -> £3,582.19
Payment 2 = Certificate 2 + VAT 2 -> £21,493.14
Work to month 3 = Groundworks + Foundations + Floor slab + Steel frame * 70% + Site running * 75% -> £67,785.40
Certificate 3 = Work to month 3 * (1 - Kept back) - Certificate 1 - Certificate 2 -> £35,469.67
VAT 3 = Certificate 3 * VAT rate -> £7,093.93
Payment 3 = Certificate 3 + VAT 3 -> £42,563.60
Paid so far = Payment 1 + Payment 2 + Payment 3 -> £77,275.35
Still to bill = Contract sum - Certificate 1 - Certificate 2 - Certificate 3 -> £17,828.27`,
  },
];
