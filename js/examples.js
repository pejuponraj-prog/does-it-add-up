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
];
