# Ledger: why do jams come from nowhere?

Primary source (S1): Y. Sugiyama, M. Fukui, M. Kikuchi, K. Hasebe, A. Nakayama, K. Nishinari, S. Tadaki, S. Yukawa,
"Traffic jams without bottlenecks: experimental evidence for the physical mechanism of the formation of a jam",
New Journal of Physics 10, 033001 (published 4 March 2008). https://doi.org/10.1088/1367-2630/10/3/033001 (open access; text read from the PDF).

| id | claim (as used on screen) | source and quote | primary? | confidence | beat | visual |
|---|---|---|---|---|---|---|
| C1 | **22 cars on a 230 m ring** (the number) | S1, sec. 3: "The circumference is 230 m, and the number of vehicles is 22." Fig. 2 caption repeats it. | primary | high | b10 (number), b3 | the ring, each car counted to 22 |
| C1b | a circle with nothing in it, flat ground; 360-degree camera at the centre | S1: "experiment using a circular road in a homogeneous lane condition on flat ground"; "A 360-degree video camera was set at the center." | primary | high | b3, b4 | the empty ring; the camera on its pole |
| C1c | 2008, physicists in Japan | S1 published 2008; all eight authors at Japanese institutions (Nagoya University, Meijo University, and others listed). | primary | high | b4 | plate |
| C2 | same speed, same gaps at the start | S1: "the vehicles were tuned so that they cruise along the circular road at the same velocity (~30 km/h) with almost uniform spacing." | primary | high | b5 | even ring from above, meter ~29 km/h |
| C3 | a small brake grows car to car | S1 abstract: "Even a tiny fluctuation grows larger and then the homogeneous movement cannot be maintained." Sec. 3: "small fluctuations appeared in the headway distances and developed as time progressed." | primary | high | b6, b7 | **reconstruction**: one scripted light tap (0.7 s at 2.2 m/s²) in an optimal-velocity car-following model stands in for the paper's spontaneous fluctuation; labelled on b5 |
| C4 | then cars stop (a jam), no obstacle | S1: "Finally, several vehicles are forced to stop completely for a moment"; "the emergence of a traffic jam with no obstacle or bottleneck." Fig. 3: jam of five vehicles about 3 min in. | primary | high | b8 | the yellow car stops |
| C5 | the jam rolls backward; highways show the same wave | S1: "the cluster itself travels backward with a velocity of roughly 20 km/h, the common value of the velocity of a jam measured on real highways (figure 5)". | primary | high | b9, b11 | red patch crawling backward on the ring, then on a highway |
| C6 | packed tight, every brake grows | S1: vehicles were put on the ring "so that the density satisfies the condition for the onset of the instability of free flow"; sec. 4: when "the density exceeds the critical value ... the free flow state becomes unstable". | primary | high | b12, b13 | close gaps, brake lamps passing back |

Reconstruction notes (honest picture):
- Every moving car in the film comes from `scenes/sim.js`, an optimal-velocity model (Bando et al. 1995, the model family the authors
  built the test to check), tuned to the paper's ring: 22 cars, 230 m, ~29 km/h at even spacing, ~41 km/h free speed (S1 reports
  ~40 km/h outside the cluster). It is a model, not the paper's data: the model's jam holds about 8 cars, the paper's held 5, and
  the film speeds the clock up (the real jam took minutes to form).
- "it comes back for you": on a ring, a backward-moving jam reaches every car in turn, so the car whose tap set it off is caught a lap
  later. This is what the model does; S1 does not identify a single starting car.
- The yellow car, its colour and its km/h meter belong to the reconstruction.
