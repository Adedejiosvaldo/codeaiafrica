"""A web page for your agent. Runs on Hugging Face Spaces (choose Gradio) or on your computer: python app.py"""
import gradio as gr

from agent import NAME
from safety import answer, new_chat


def respond(text, shown, messages, request: gr.Request):
    messages = messages or new_chat()
    # On Hugging Face the visitor's address arrives in a header
    person = (request.headers.get("x-forwarded-for") or request.client.host).split(",")[0].strip()
    reply = answer(person, text, messages)
    shown = shown + [{"role": "user", "content": text}, {"role": "assistant", "content": reply}]
    return "", shown, messages


with gr.Blocks(title=NAME) as page:
    gr.Markdown(f"# {NAME}\nI'm an AI, so I can be wrong. Please don't share passwords, PINs or account numbers.")
    window = gr.Chatbot(type="messages", height=420)
    box = gr.Textbox(placeholder="Type your message", show_label=False)
    memory = gr.State(None)
    box.submit(respond, [box, window, memory], [box, window, memory])

if __name__ == "__main__":
    page.launch()
