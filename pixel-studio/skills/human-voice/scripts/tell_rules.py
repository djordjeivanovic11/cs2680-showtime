"""The tell catalogue as data: what tells.py looks for in spoken text.

UPDATED 2026-11-07. Tells drift with each model generation ("delve" fell, "quietly" rose), so
refresh these lists every quarter: re-read Wikipedia's "Signs of AI writing" era list, run
tells.py over the latest drafts of every channel, and add any phrase that shows up in 3+
independent scripts. Sources for every family: references/research/ai-tendencies.md (ids in
brackets) and channels/<id>/audits/human-voice.md (each channel's own films).

This file is for the linter and the reviewers. Do not paste these lists into a writer's prompt:
naming a phrase primes it (ai-tendencies.md §7, W1). Writers get the positive method in SKILL.md.

Each rule: (id, family, label, patterns, flags, mode)
  mode = ("each", LEVEL)            every hit is a finding at LEVEL
  mode = ("rate", per_min, minimum) a film of M minutes may use it max(minimum, ceil(per_min*M))
                                    times; over that WARN, over twice that ERROR
The family name is what the cluster check counts: 3+ families in one beat is an ERROR.
"""
import re

I = re.I
S = r"(?:^|(?<=[.?!]\s))"  # start of a sentence in joined spoken text
A = r"['’]"                  # straight or curly apostrophe

RULES = [
    # ---------------------------------------------------------------- negation family [S1, NP*]
    ("contrast", "contrast", "\"not X, Y\" contrast and its disguises", [
        r"[a-z], not (?:a|an|the|by|in|on|because|for|every|just|from|its|their|our|your|about|that|how|what|when|where|with|more|all|enough|proof|sure)\b[^.?!]{0,50}[.?!]",
        S + r"Not (?!quite|yet|always|every|fully|really|much|all|even|one\b|a thing|that\b|everyone|everything|many|long|for long)[^.?!]{1,50}[.,] ?[A-Z]",
        r"\b(?:It|That|This|They|These|The \w+) (?:isn['’]t|doesn['’]t|didn['’]t|wasn['’]t|won['’]t|aren['’]t|is not|was not|does not|did not|are not)\b[^.?!]{1,60}\. (?:It|That|This|They|These|Instead|Only|Just)\b[^.?!]{1,60}[.?!]",
        r"\b(?:it|this|that)(?:['’]s not|\s+is not|\s+isn['’]t)\s+(?:just\s+|merely\s+|only\s+)?[^.?!]{1,60}?[.,;]\s*(?:it|this|that)(?:['’]s|\s+is)\b",
        r"\bnot (?:just|merely|only) [^.?!]{1,60},? but(?: also)?\b",
        r"\bthe (?:real |actual |true |only )?(?:question|problem|issue|point|story|lesson|catch|trick) (?:isn['’]t|is not|wasn['’]t|was not)\b",
        S + r"Forget (?:about )?[^.?!]{1,40}\.",
        r",\s+no (?:guessing|wasted|fuss|hassle|surprises|waiting|need|extra)\b[^.?!]{0,25}[.]",
    ], 0, ("rate", 0.25, 1)),
    ("contrast-hard", "contrast", "set-piece contrast (\"isn't about X, it's about Y\", \"less X, more Y\", \"more than just\", \"No X. No Y. Just Z.\")", [
        r"\b(?:isn['’]t|wasn['’]t|is not|was not)\s+(?:really\s+|just\s+)?about\b[^.?!]{1,60}[.,;]\s*(?:it|this|that)['’]?s?\s+(?:is\s+|was\s+)?(?:really\s+)?about\b",
        r"\bless\s+(?:of\s+)?(?:a\s+)?[a-z]+(?:\s+[a-z]+)?,\s*more\b",
        r"\bmore than (?:just|merely|simply)\b",
        r"(?:^|[.!?]\s+)No\s+[^.?!]{1,30}\.\s+No\s+[^.?!]{1,30}\.\s+(?:Just|Only|Simply)\b",
        r"\bno [\w ]{1,25}, no [\w ]{1,25}(?:, (?:and )?no [\w ]{1,25})?,? (?:just|only)\b",
        r"\?\s+(?:No|Nope|Not quite|Not exactly|Not even close)[.,]\s+[A-Z]",
    ], 0, ("each", "ERROR")),

    # ---------------------------------------------------------------- reveals and announcers [S2, L7, R*, A1-A3]
    ("reveal", "reveal", "question reveal (\"The answer?\", \"Why? Because...\")", [
        S + r"(?:The |Here['’]s the |And the |So the )?(?:answer|result|catch|problem|reason|truth|twist|kicker|solution|secret|difference|culprit|verdict|surprise|trick|upshot|punchline|payoff)\s*[?:]",
        S + r"(?:So |But |And )?(?:Why|How|What)\b[^.?!]{3,90}\?\s+(?:Because|Simple|Simply|Well,|The (?:short )?answer|It['’]s (?:because|simple)|Turns out)\b",
        r"\b(?:and|but) the (?:best|worst|craziest|weirdest|scariest|strangest) part\?",
    ], 0, ("each", "ERROR")),
    ("announcer", "reveal", "announcer phrase (\"here's the thing/catch/twist\", \"where it gets interesting\")", [
        r"\bhere['’]?s (?:the )?(?:thing|catch|twist|kicker|deal|kicker|crazy part|wild part|best part|weird part)\b",
        r"\bwhere (?:it|things|this|that) gets? (?:interesting|weird|strange|wild|crazy|complicated|tricky|good)\b",
        r"\b(?:what happened next|let that sink in|think about that|read that again|and that['’]s not all|but wait|stay with me|little did (?:they|he|she|we) know|fast[- ]forward to|believe it or not|you won['’]t believe|strap in|buckle up|spoiler(?: alert)?|plot twist)\b",
        r"\b(?:and )?that['’]s when things got\b",
    ], I, ("each", "ERROR")),
    ("reveal-opener", "reveal", "reveal opener (\"Here's something odd.\", \"It turns out\")", [
        S + r"(?:Now |But |And |So )?Here(?:['’]s| is) (?:the|a|one|something|what|why|how)\b[^.?!]{0,30}[.:](?= |$)",
        r"\b(?:as it turns out|it turns out|turns out)\b",
    ], 0, ("rate", 0.1, 1)),
    ("fake-engagement", "reveal", "fake engagement (\"You might be wondering\", \"Sounds simple, right?\")", [
        r"\b(?:you (?:might|may|could) (?:be )?(?:wonder|think|ask|say)\w*|you['’]re (?:probably )?(?:wondering|thinking))\b",
        r"\bsounds? (?:simple|easy|boring|complicated|crazy|impossible|obvious)[^.?!]{0,20}[?.]",
        r"\b(?:right|yeah)\?(?=\s|$)",
    ], I, ("rate", 0.1, 1)),
    ("feel-for-you", "reveal", "telling the viewer what to feel (\"this is wild\")", [
        r"\b(?:pretty|totally|absolutely|kind of) (?:wild|insane|crazy|mind-blowing|incredible)\b",
        r"\b(?:this|that|it)(?:['’]s| is) (?:wild|insane|crazy|mind-blowing|mind-bending|nuts|amazing|incredible)\b",
        r"\b(?:wild|crazy|insane), right\?",
        r"\bisn['’]t (?:that|it) (?:amazing|incredible|wild|crazy|fascinating)\b",
    ], I, ("each", "ERROR")),

    # ---------------------------------------------------------------- signposting and stamps [S13, A5, audit]
    ("signpost", "signpost", "signposting (\"Let's look at\", \"In this video\", \"Now, X.\", \"First... Second...\")", [
        r"\b(?:let['’]s (?:explore|unpack|break (?:it|this) down|take a (?:closer )?look|look at|talk about|turn to|get (?:into|started)|start with|see how|see what|dive)|before we (?:dive|jump|get)|in this (?:video|film|episode)|we['’]ll (?:explore|look at|cover)|moving on to)\b",
        S + r"(?:Now|Next|First|Second|Third|Fourth|Finally|Today|Lastly)\b,?\s[^.?!]{0,40}[.?!]",
        r"\b(?:so|now),? (?:how|what|why) does (?:it|this|that) (?:work|happen)\?",
    ], 0, ("rate", 0.3, 2)),
    ("naming-stamp", "stamp", "naming stamp (\"that's called X\", \"engineers call it X\")", [
        r"\b(?:engineers|scientists|researchers|people|programmers|we) call (?:it|this|that|them)\b",
        r"\b(?:is|are|was|were) called\b", r"\b(?:that|it|this)['’]s called\b", r"\bthis is called\b",
        r"\b(?:is|are) known as\b", r"\bgoes by the name\b",
        S + r"That['’]s (?!it\b|all\b|right\b|true\b|why\b|how\b|fine\b|enough\b|because\b|not\b|what\b|where\b|when\b)(?:the )?[a-z]+(?: [a-z]+)?\.(?= |$)",  # "That's tensor parallelism."
    ], 0, ("rate", 0.25, 1)),
    ("command", "command", "command opener (Picture, Imagine, Notice, Look, Watch)", [
        S + r"(?:Now )?(?:Picture|Imagine|Notice|Look|Watch|Think about|Think of|Suppose|Remember|Consider|Take a (?:look|guess|second)|Make a guess|Pick one|Guess)\b",
    ], 0, ("rate", 0.3, 2)),
    ("caption", "caption", "line that captions the picture (\"Here we see\", \"This is the X.\")", [
        r"\bhere we (?:see|have)\b", r"\bas you can see\b", r"\bon (?:the )?screen (?:now|here)\b",
        S + r"(?:This|That|These) (?:is|are) (?:the|our|a|one) [a-z]+(?: [a-z]+)?\.(?= |$)",
        S + r"Here(?:['’]s| is| are) (?:one|a|an|our|the) [a-z]+(?: [a-z]+)?\.(?= |$)",
    ], 0, ("rate", 0.2, 1)),
    ("connector-q", "question", "connector question (\"So what...?\", \"But why...?\")", [
        S + r"(?:And )?(?:So|Then|But) (?:what|why|how|where|who|which|does|do|is|can|could|would|did|will|should)\b[^.?!]*\?",
    ], 0, ("rate", 0.3, 2)),

    # ---------------------------------------------------------------- closers and meta [S7, T1, A27]
    ("meta", "zinger", "meta line or zinger closer (\"That's the whole trick.\", \"And that changes everything.\")", [
        r"\b(?:this|that|here)['’]?s? (?:is )?(?:the|a) (?:key|crucial|important|whole|real|big|main) (?:part|point|idea|insight|trick|secret|lesson|takeaway|thing)\b",
        r"\b(?:and )?that['’]?s (?:the|exactly the|precisely the) (?:point|whole|beauty|magic|genius|difference|secret|trick)\b",
        r"\bthat['’]s (?:it|all)[.!]",
        r"\b(?:and )?that['’]s (?:everything|why it matters|the whole thing|the whole story)\b",
        r"\b(?:and )?that changes everything\b|\beverything changed\b|\bnothing (?:would|was|will) (?:ever )?be the same\b|\bthe rest is history\b",
        r"\b(?:this|that) (?:is|was) (?:important|key|crucial)[.!]",
        r"\bremember (?:this|that)[.!]",
        r"\bsimple as that\b|\bnothing more,? nothing less\b",
        r"\bthe (?:bottom line|takeaway|key (?:takeaway|insight|point|idea))\b|\bat its core\b|\bat the end of the day\b",
    ], I, ("rate", 0.1, 1)),
    ("real-x", "zinger", "crowned framing (\"the real problem\", \"the whole point\")", [
        r"\bthe (?:real|actual|true|honest|whole|entire)\s+(?:point|problem|question|story|reason|secret|issue|answer|culprit|lesson|difference|danger|magic|game|deal|thing)\b",
    ], I, ("rate", 0.1, 1)),
    ("closer", "zinger", "chatty closer (\"the next time you...\", \"let me know\")", [
        r"\bthe next time you\b|\bwhat do you think\?|\blet me know\b|\bin the comments\b",
        r"\bonly time will tell\b|\bthe future is bright\b",
    ], I, ("each", "ERROR")),

    # ---------------------------------------------------------------- vocabulary [L*, A10-A20]
    ("drama-adverb", "vocab", "drama or sincerity adverb (quietly, genuinely, honestly, truly)", [
        r"\b(?:quietly|genuinely|honestly|truly|profoundly|undeniably|frankly|deeply)\b",
    ], I, ("rate", 0.0, 1)),
    ("claude-metaphor", "vocab", "model-favourite metaphor (load-bearing, sit with, the shape of)", [
        r"\b(?:load[- ]bearing|sit(?:s|ting)? with (?:it|that|this)|the engine of|(?:does|doing) the heavy lifting|the whole game|the shape of (?:it|the|this)|lean(?:s|ing)? into|double[- ]click|throughline|north star|pressure[- ]test)\b",
    ], I, ("each", "ERROR")),
    ("stock-phrase", "vocab", "stock or promotional phrase (\"serves as\", \"turning point\", \"pave the way\")", [
        r"\b(?:poignant|interplay|ever[- ](?:evolving|changing)|fast[- ]paced world|rich (?:history|tapestry)|sense of purpose|powerful reminder|nestled|in the heart of|renowned|diverse array|a (?:rich|vast) (?:array|range|tapestry))\b",
        r"\b(?:serves|stands|functions) as (?:a|an|the)\b",
        r"\b(?:indelible mark|enduring legacy|lasting legacy|turning point|watershed moment|sea change|game[- ]chang(?:er|ing)|paradigm shift|ripple effect)\b",
        r"\b(?:garner(?:ed|s)?|bolster(?:ed|s)?|shed(?:s|ding)? light|pave(?:s|d)? the way|valuable insights|comprehensive|holistic|cutting[- ]edge|unlock(?:s|ed|ing)?|unleash(?:es|ed)?|supercharg\w+|deep dive|rabbit hole|dive (?:in|into|deeper))\b",
        r"\b(?:fascinating|captivating|mesmeri[sz]ing|astonishing|staggering|empower(?:s|ing)?|streamline|elevate[sd]?)\b",
    ], I, ("each", "ERROR")),
    ("written-connector", "vocab", "written-register connector (thus, hence, consequently, that said)", [
        r"\b(?:consequently|subsequently|nevertheless|nonetheless|accordingly|thus|hence|thereby|whereby|henceforth|that said|having said that|with that said)\b",
    ], I, ("each", "ERROR")),
    ("chatbot", "vocab", "chatbot residue (\"Great question\", \"I hope this helps\")", [
        r"\b(?:certainly[!,]|great question|good question|i hope this helps|you['’]re absolutely right|as an ai|would you like me to)\b",
    ], I, ("each", "ERROR")),
    ("vague-authority", "vocab", "vague authority (\"studies show\", \"many experts\")", [
        r"\b(?:studies|research|data|evidence|surveys) (?:show|shows|suggest|suggests|indicate|indicates|reveal|reveals|has shown|have shown)\b",
        r"\b(?:industry (?:reports|observers|experts)|critics (?:argue|say)|many (?:people|experts|scientists)|some (?:people|experts|critics))\b",
        r"\b(?:numerous|countless|a (?:wide )?(?:variety|range|host) of|a wide array of)\b",
    ], I, ("rate", 0.0, 1)),

    # ---------------------------------------------------------------- explaining [E*, A21-A23, A31-A32]
    ("personify", "explain", "the machine as a person (the model wants, thinks, decides, knows)", [
        r"\b(?:the )?(?:model|network|AI|algorithm|system|computer|machine|program|chatbot|LLM|chip) (?:\w+ ){0,2}?(?:wants|thinks|decides|knows|understands|tries|realizes|believes|feels|struggles|wonders|imagines|notices|remembers|forgets|cares)\b",
    ], 0, ("rate", 0.15, 1)),
    ("metaphor-marker", "explain", "metaphor marker (think of it as, imagine, it's like a)", [
        r"\b(?:think of (?:it|this|that|\w+) as|imagine (?:that|a|an|you|if)|picture (?:a|an|this|that|it)|it['’]s (?:a bit |a little |kind of |sort of )?like (?:a|an)|acts like|works like|you can think of)\b",
    ], I, ("rate", 0.3, 2)),
    ("hedge", "hedge", "hedge or disclaimer tail (\"not proof\", \"one team's test\", stacked may/might)", [
        r"\b(?:not|isn['’]t|aren['’]t) (?:proof|a promise|a guarantee|the whole story|the full picture)\b",
        r"\b(?:one|a) (?:team|study|lab|company)['’]s (?:test|result|report|estimate|claim)\b",
        r"\bdoesn['’]t (?:guarantee|prove|mean every)\b",
        r"\bin our (?:estimate|reading|example)\b",
        r"\b(?:a|one) (?:projection|prediction|illustration|estimate|simplification), not\b",
        r"\b(?:may|might|could|tends? to|arguably|perhaps|potentially|possibly)\b(?:\W+\w+){0,6}?\W+(?:may|might|could|tends? to|arguably|perhaps|potentially|possibly)\b",
    ], I, ("rate", 0.2, 1)),
    ("both-sides", "hedge", "both-sidesing (\"on the one hand\", \"it's complicated\")", [
        r"\b(?:on (?:the )?one hand|on the other hand|reasonable people (?:disagree|differ)|it['’]s complicated|the truth (?:is|lies) (?:somewhere )?in (?:the )?(?:middle|between))\b",
    ], I, ("rate", 0.0, 1)),
    ("result-tail", "tail", "result tail (\", making it...\", \", allowing...\")", [
        r",\s+(?:making|allowing|ensuring|enabling|leading to|resulting in|helping|giving|offering|providing|creating|sparking|fueling|driving|triggering|shaping|prompting|forcing)\s+(?:it|them|him|her|us|this|that|the|a|an|new|more|even|sure)\b",
    ], I, ("rate", 0.15, 1)),
    ("listicle", "signpost", "listicle frame (\"three key reasons\", \"Firstly,\")", [
        r"\b(?:three|four|five|six|seven)\s+(?:key |main |big |major |simple |important )?(?:things|factors|reasons|ways|lessons|steps|secrets|rules|mistakes|myths)\b",
        r"\b(?:firstly|secondly|thirdly|lastly),",
    ], I, ("rate", 0.0, 1)),
    ("stock-example", "generic", "stock example or name (Elara, a small coastal town, imagine a baker)", [
        r"\b(?:Elara|Elias|Mara|Kael|Lyra|Thorne|Sarah Chen|Elena Voss)\b",
        r"\b(?:lighthouse keeper|small (?:coastal |fishing )?(?:town|village)|quiet (?:village|town)|dusty (?:attic|library)|old clockmaker)\b",
        r"\b(?:imagine|picture|suppose|say) (?:a|an) (?:small business|baker|farmer|student|teacher|user|customer)\b",
    ], I, ("each", "WARN")),

    # IOUs and vague verbs live in lint_script.TEACHING_PHRASES (the teaching skill owns them);
    # tells.py reports them too when it runs on its own.

    # ---------------------------------------------------------------- punctuation the voice can't perform [S9, A36]
    ("dash", "punct", "dash or spaced hyphen (two sentences, or a clause with which/because)", [
        r"—", r"\w\s[-–]\s\w", r"\s--\s|\w--\w",
    ], 0, ("each", "ERROR")),
]

# Words newer models overuse, on top of lint_script.BANNED_WORDS. Each hit is an ERROR.
EXTRA_WORDS = {
    "tapestries", "enduring", "nestled", "boasts", "intricately", "resonate", "resonates",
    "synergy", "game-changer", "ever-evolving",
}

COMPILED = [(rid, fam, label, [re.compile(p, flags) for p in pats], mode) for rid, fam, label, pats, flags, mode in RULES]
