from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.dependencies import Database, guest_write
from app.schemas.chat import ChatReply, ChatRequest
from app.services import chat

router = APIRouter(tags=["Trợ lý AI"])
GuestWrite = Annotated[dict, Depends(guest_write)]


@router.post("/chat/messages", response_model=ChatReply, status_code=201)
def reply(conn: Database, session: GuestWrite, body: ChatRequest) -> dict:
    return chat.reply_to_message(conn, session, body)
