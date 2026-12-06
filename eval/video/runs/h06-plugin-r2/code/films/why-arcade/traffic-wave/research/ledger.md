# Ledger: why do traffic jams appear from nowhere?

Primary source (read in full, PDF from the publisher, open access):
Y. Sugiyama, M. Fukui, M. Kikuchi, K. Hasebe, A. Nakayama, K. Nishinari, S. Tadaki, S. Yukawa,
"Traffic jams without bottlenecks: experimental evidence for the physical mechanism of the formation of a jam",
New Journal of Physics 10 (2008) 033001. doi:10.1088/1367-2630/10/3/033001. Received 14 Nov 2007, published 4 Mar 2008.

| # | Claim (on screen) | Source quote | Primary? | Confidence | Beat | Visual |
|---|---|---|---|---|---|---|
| L1 | **22 cars** on a ring road (THE NUMBER) | "The circumference is 230m, and the number of vehicles is 22." (Experiment section; also Figure 2 caption) | primary | high | b4 | 22 cars light up one by one round the ring as the meter counts to 22 |
| L2 | the ring is 230 m round | same sentence | primary | high | b4 (meter label) | the ring |
| L3 | drivers were asked to hold about 30 km/h | "The drivers were requested to cruise at about 30kmh-1." | primary | high | b5 | plate "hold 30 km/h", steady ring |
| L4 | no obstacle, no bottleneck; flat ground, one lane | "a circular road in a homogeneous lane condition on flat ground"; "the emergence of a traffic jam with no obstacle or bottleneck" | primary | high | b3, b10 | empty flat ring, meter "obstacles ahead 0" |
| L5 | a camera stood at the centre | "A 360-degree video camera was set at the center." | primary | high | b3 | a mast with a camera at the ring's centre |
| L6 | a tiny fluctuation grows until the even flow breaks | Abstract: "Even a tiny fluctuation grows larger and then the homogeneous movement cannot be maintained." | primary | high | b6-b9 | one brake tap, brake lights spreading back |
| L7 | cars in the jam stop completely; cars outside move freely (~40 km/h) | "The vehicles inside the cluster of the jam stop completely, and the vehicles outside move freely (~40kmh-1)." | primary | high | b9, b12 | stopped cluster, free cars |
| L8 | the jam moves backward, about 20 km/h; cars leave the front, others join the back | "The vehicle at the front of the cluster starts to accelerate and escapes from it, while another vehicle reaches the back of the cluster ... the cluster itself travels backward with a velocity of roughly 20kmh-1" | primary | high ("roughly") | b11, b12 | the red cluster sliding backward round the ring |
| L9 | that's the same speed as jams on real highways | "roughly 20kmh-1 — the common value of the velocity of a jam measured on real highways (figure 5)"; Abstract: "propagates backward like a solitary wave with the same speed as that of a jam cluster on a highway" | primary (for the claim that it matches; they cite refs 13-15) | high | b13 | highway at dusk, red wave rolling back |
| L10 | a bottleneck is only a trigger, not the origin | Abstract: "a bottleneck is only a trigger" (their framing) / "the emergence of a jam ... does not require the existence of a bottleneck" | primary | high | b15 share line | |

## Reconstruction notes
- Every moving car is a deterministic simulation (optimal-velocity model, the family the authors use: Bando, Hasebe, Nakayama, Shibata, Sugiyama 1995, ref [4]/[12]),
  tuned so cruise is about 29 km/h, free cars about 40 km/h, and the jam drifts back at about 22 km/h. It is labelled "reconstruction".
- In the real experiment the jam took longer to grow; in our model one driver eases off for one second and the first full stop comes about 13 s later. Labelled "simulation".
- The paper does not name the test site's town, so the film doesn't either (tag: "sugiyama et al., 2008, japan"; all authors are at Japanese institutions).
- The highway scene is illustrative (same model, unrolled); the claim on it is only L9.
