from .steps import code, explain, gaps, order, predict

WEEK7 = {
    "week": 7,
    "title": "Ask your documents",
    "ability": "Answers from a document and says where it found the answer",
    "intro": "Your agent can search short answers. Real knowledge lives in documents. Today you'll split one into pieces, find the right piece, "
             "and make your agent show its source. This is called **RAG**: retrieval-augmented generation.",
    "share": "<<agent_name>> now shows where its answers come from. I checked one, and it said: ",
    "steps": [
        predict("chunks", "Why not send the whole document?",
                "`DOC` is loaded for you. It's a short <<doc_name>>. A real one could be 200 pages.",
                "Why split a long document into pieces first?",
                ["Models can't read documents", "So you only send the parts that matter, which is cheaper and easier for the model", "To make the document shorter"], 1,
                "You'd pay for every page, every time, and the important line can get lost. Sending 2 good pieces beats sending 200 pages.", lesson="Split it"),
        code("look", "Read it first",
             "Never build on a document you haven't read. Problems in the document become problems in the answers.",
             "Print the document, then count its characters with `len(...)` and save that in `size_of_doc`.",
             'print(DOC)\nsize_of_doc = \nprint(size_of_doc, "characters")\n',
             """assert size_of_doc == len(DOC), "Use len(DOC) to count the characters." """,
             "size_of_doc = len(DOC)", 'print(DOC)\nsize_of_doc = len(DOC)\nprint(size_of_doc, "characters")\n', lesson="Split it"),
        gaps("split", "Split at natural breaks",
             """A good piece is about **one** thing. This document has a blank line between sections, so split there.

In Python, `\\n` means "new line". A blank line is two in a row: `\\n\\n`.""",
             "Fill the gap to split `DOC` into sections, then give each one a number.",
             'def split_doc(text):\n    parts = text.split("____")\n    return [p.strip() for p in parts if p.strip()]\n\nfor number, piece in enumerate(split_doc(DOC)):\n    print(number, piece[:50])\n',
             ["\\n\\n"],
             """_p = split_doc(DOC)
assert len(_p) == 5, f"This document has 5 sections, but you made {len(_p)}. Split at a blank line."
assert split_doc("a\\n\\n\\n\\nb") == ["a", "b"], "Keep the part that skips empty pieces." """,
             "A blank line is two new lines in a row. Type backslash n, twice.",
             agent="split_doc", defines=["split_doc"], lesson="Split it"),
        predict("bad-split", "What a bad split does",
                "Imagine splitting every 40 characters instead. One piece ends with: \"The deposit is not\" and the next one starts with: \"refunded once we begin\".",
                "What could go wrong?",
                ["Nothing, the words are all there", "The agent might read only the first piece and give the wrong answer", "Python will crash"], 1,
                "Each piece is searched and read on its own. Cut a rule in half and you change what it says. Many wrong RAG answers start here, not in the model.", lesson="Split it"),
        gaps("retrieve", "Find the right pieces",
             """This is last week's search with one change: it returns the best **two** pieces, with their numbers, so your agent can say where it looked.

`sorted(..., reverse=True)` puts the highest scores first, and `[:k]` keeps the first `k`.""",
             "Fill the gaps in `retrieve`.",
             'PIECES = []\nPIECE_NUMBERS = []\n\ndef retrieve(question, k=2):\n    if not PIECES:\n        PIECES.extend(____(DOC))\n        PIECE_NUMBERS.extend(embed(PIECES))\n    numbers = embed(question)\n    scores = [similarity(numbers, n) for n in PIECE_NUMBERS]\n    ranked = sorted(range(len(PIECES)), key=lambda i: scores[i], reverse=____)\n    return [(i, PIECES[i]) for i in ranked[:____]]\n\nfor number, piece in retrieve("<<doc_question>>"):\n    print(number, piece[:60])\n',
             ["split_doc", "True", "k"],
             """_r = retrieve("<<doc_question>>")
assert len(_r) == 2, "With k=2, retrieve should return 2 pieces."
assert len(retrieve("<<doc_question>>", k=1)) == 1, "Use k to decide how many pieces to keep."
_s = [similarity(embed("<<doc_question>>"), n) for n in PIECE_NUMBERS]
assert _r[0][0] == max(range(len(_s)), key=lambda i: _s[i]), "The best piece should come first. Sort from high to low." """,
             "Split the document with your own function. Highest first means reversed. Keep k of them.",
             agent="retrieve", defines=["PIECES", "PIECE_NUMBERS", "retrieve"], lesson="Find it"),
        order("search-doc", "Hand them over with labels",
              """Label each piece, so the model can name its source, like [2].

`"\\n\\n".join(...)` glues a list of texts together with a blank line between them.""",
              "Tap the lines in order to build `search_doc`.",
              ["def search_doc(question):", "    found = retrieve(question)", "    labelled = [f\"[{number}] {piece}\" for number, piece in found]", "    return \"\\n\\n\".join(labelled)"],
              """_t = search_doc("<<doc_question>>")
assert isinstance(_t, str) and "[" in _t, "search_doc should return the labelled pieces as one text." """,
              "Find the pieces, label them, then join them.",
              agent="search_doc", defines=["search_doc"], lesson="Find it"),
        gaps("tool", "Add it to your agent",
             """The description does two jobs here: it says when to use the tool, and it tells the model to show its source.""",
             "Fill the gaps to add `search_doc` as a tool.",
             'TOOLS = [t for t in TOOLS if t["function"]["name"] != "search_doc"] + [{\n    "type": "function",\n    "function": {\n        "name": "____",\n        "description": "Search the <<doc_name>>. Answer only from what it returns, and show the number of the piece you used, like [2]. If the answer isn\'t there, say so.",\n        "parameters": {\n            "type": "object",\n            "properties": {"____": {"type": "string"}},\n            "required": ["question"],\n        },\n    },\n}]\nFUNCTIONS = {**FUNCTIONS, "search_doc": search_doc}\nprint([t["function"]["name"] for t in TOOLS])\n',
             ["search_doc", "question"],
             """_f = TOOLS[-1]["function"]
assert _f["name"] == "search_doc", "The name must match your function."
assert "question" in _f["parameters"]["properties"], "The input is called question." """,
             "Look at `def search_doc(question):`.",
             agent="doc_tools", defines=["TOOLS", "FUNCTIONS"], lesson="Use it"),
        code("ask", "Ask, then check the source",
             "An answer with a source is only useful if someone checks it. Today that's you.",
             "Ask your agent the question below, with a log. Then find the piece it used and make sure the answer is really there.",
             'log = []\nquestion = "<<doc_question>>"\nanswer = \nprint(answer)\nfor line in log:\n    print(line)\n',
             """assert isinstance(answer, str) and answer.strip(), "answer should hold what run_agent brings back."
assert "run_agent(" in __code__ and "log=log" in __code__.replace(" ", ""), "Use run_agent(question, log=log)." """,
             "answer = run_agent(question, log=log)",
             'log = []\nquestion = "<<doc_question>>"\nanswer = run_agent(question, log=log)\nprint(answer)\nfor line in log:\n    print(line)\n', lesson="Use it"),
        code("break-it", "Ask what isn't there",
             "The search always returns something, even when nothing fits. Will your agent notice?",
             "Ask your agent something the document doesn't cover, and save the reply in `honest`.",
             'honest = \nprint(honest)\n',
             """assert "run_agent(" in __code__, "Use run_agent(...)."
assert isinstance(honest, str) and honest.strip(), "honest should hold your agent's reply." """,
             'honest = run_agent("<<doc_missing>>")', 'honest = run_agent("<<doc_missing>>")\nprint(honest)\n', lesson="Break it"),
        explain("why", "Search problem or model problem?",
                "When a RAG agent is wrong, there are two suspects: it found the wrong piece, or it read the right piece badly.",
                "How could you use the log to tell which one it was?", lesson="Break it"),
        code("chunker", "Compare with a real chunker",
             """Real documents don't always have neat blank lines. The `chunk` helper uses the open-source [RAG Document Chunker](https://github.com/Adedejiosvaldo/rag-chunker), which tries paragraphs, then lines, then sentences, then words.""",
             "Split `DOC` with `chunk(DOC, size=200, overlap=20)` into `pro`, and count how many pieces end with a full stop in `clean`.",
             'pro = \nclean = \nprint(clean, "of", len(pro), "pieces end cleanly")\n',
             """assert isinstance(pro, list) and len(pro) >= 4, "pro should be chunk(DOC, size=200, overlap=20)."
assert clean == sum(p.strip().endswith(".") for p in pro), "Count the pieces where piece.strip().endswith(\\".\\") is True." """,
             'pro = chunk(DOC, size=200, overlap=20)\nclean = sum(p.strip().endswith(".") for p in pro)',
             'pro = chunk(DOC, size=200, overlap=20)\nclean = sum(p.strip().endswith(".") for p in pro)\nprint(clean, "of", len(pro), "pieces end cleanly")\n', stretch=True, lesson="Go deeper"),
    ],
}
