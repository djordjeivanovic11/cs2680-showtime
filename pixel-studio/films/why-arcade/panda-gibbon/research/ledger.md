# Ledger: why did an ai call a panda a gibbon? (film 94)

Read on 2026-11-14 from the full text of both papers (PDFs from arxiv.org). No video is a source.

## The number

**L1. A photo the network called "panda" with 57.7% confidence was called "gibbon" with 99.3% confidence after a change too small to see.**
Source: Goodfellow, I. J., Shlens, J., Szegedy, C. "Explaining and Harnessing Adversarial Examples." arXiv:1412.6572 (submitted December 2014; published as a conference paper at ICLR 2015). Figure 1 and its caption.
- Figure 1 shows three pictures: the photo, labelled "panda", 57.7% confidence; the added pattern multiplied by .007, labelled "nematode", 8.2% confidence; the sum, labelled "gibbon", 99.3 % confidence.
- Caption: "A demonstration of fast adversarial example generation applied to GoogLeNet (Szegedy et al., 2014a) on ImageNet. By adding an imperceptibly small vector whose elements are equal to the sign of the elements of the gradient of the cost function with respect to the input, we can change GoogLeNet's classification of the image. Here our ϵ of .007 corresponds to the magnitude of the smallest bit of an 8 bit image encoding after GoogLeNet's conversion to real numbers."
- What the number is: the confidence one image-recognition network (GoogLeNet, trained on ImageNet) gave to its top label for one photo, before and after. It is one demonstration, not an average over many photos. The film says "a computer" / "the machine" and shows "in one test" by naming the source on the number's plate.
- The authors' address on the paper is Google Inc., Mountain View.

## Other claims

**L2. To the network a photo is a grid of numbers.** Same paper, section 3: the input is a vector x of pixel values; "digital images often use only 8 bits per pixel so they discard all information below 1/255 of the dynamic range." The film draws a small patch of the photo as numbered tiles (0 to 255). The tile values on screen are read from the film's own drawn panda picture, not from the paper's photo: a drawing of the idea, labelled "drawn larger" where the change is exaggerated.

**L3. Every number was moved by about the smallest step the image can store.** Figure 1 caption (quoted above): ϵ of .007 is the magnitude of the smallest bit of an 8 bit image. The film shows each tile going one step up or one step down ("one step up or down").

**L4. Each change went in the direction that hurt the right answer most, and the small changes add up.** Same paper, section 4: the perturbation is η = ϵ sign(∇x J(θ, x, y)), "the fast gradient sign method"; section 3: "we can make many infinitesimal changes to the input that add up to one large change to the output." The film says every nudge pushed the machine's answer the same way and the pushes add up.

**L5. To a person nothing changed.** Figure 1 caption: "imperceptibly small vector". The two pictures in the film are the same drawing; the film does not claim to show the paper's actual photo.

**L6. The machine was surer of "gibbon" than it had been of "panda".** 99.3% against 57.7%, both from Figure 1 (L1).

**L7. Stickers on a stop sign made a sign classifier read a speed limit.**
Source: Eykholt, K., Evtimov, I., Fernandes, E., Li, B., Rahmati, A., Xiao, C., Prakash, A., Kohno, T., Song, D. "Robust Physical-World Attacks on Deep Learning Visual Classification." CVPR 2018, arXiv:1707.08945. Abstract: "With a perturbation in the form of only black and white stickers, we attack a real stop sign, causing targeted misclassification in 100% of the images obtained in lab settings, and in 84.8% of the captured video frames obtained on a moving vehicle (field test) for the target classifier." The target class was Speed Limit 45.
- The film shows a stop sign with black and white stickers and the machine's card reading "speed limit 45", with the label "a sign classifier, in tests". It does not say a car was fooled on the road, and it gives no count for this.
- The sticker layout on screen is the film's own drawing, not a copy of the paper's pattern.

**L8. "It adds up numbers, and a sum can be tipped."** The film's plain wording of L4 and of the paper's explanation (section 3, "The linear explanation of adversarial examples": the activation grows by ϵmn for n dimensions, so "a simple linear model can have adversarial examples if its input has sufficient dimensionality").

## What the film does not say
- Not that every image recogniser today fails this way, and nothing about how to do it: it explains the idea only.
- Not that the machine "thinks" the panda looks like a gibbon; it reports a label and a confidence.
- "ninety-nine percent sure" in the closing line is the rounded 99.3% of L1; the exact number is on screen.
