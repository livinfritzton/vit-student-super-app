from fastapi import APIRouter, HTTPException, Query
from typing import Optional

router = APIRouter(prefix="/ebooks", tags=["E-Book Library"])

# Temporary sample catalogue. Replace/add records when VIT library metadata
# and authorized reading URLs are supplied by the user/library.
BOOKS = [
    {"id":"gutenberg-1342", "title":"Pride and Prejudice", "author":"Jane Austen", "category":"Classic Fiction", "description":"A classic novel exploring relationships, family and society.", "language":"English", "format":"Online HTML / eBook", "url":"https://www.gutenberg.org/ebooks/1342", "source":"Project Gutenberg", "sample":True},
    {"id":"gutenberg-11", "title":"Alice's Adventures in Wonderland", "author":"Lewis Carroll", "category":"Fantasy", "description":"Alice follows a curious journey through the imaginative world of Wonderland.", "language":"English", "format":"Online HTML / eBook", "url":"https://www.gutenberg.org/ebooks/11", "source":"Project Gutenberg", "sample":True},
    {"id":"gutenberg-1661", "title":"The Adventures of Sherlock Holmes", "author":"Arthur Conan Doyle", "category":"Mystery", "description":"A collection of detective stories featuring Sherlock Holmes.", "language":"English", "format":"Online HTML / eBook", "url":"https://www.gutenberg.org/ebooks/1661", "source":"Project Gutenberg", "sample":True},
]

@router.get("")
def list_ebooks(search: Optional[str] = Query(default=None), category: Optional[str] = Query(default=None)):
    rows = BOOKS
    if search:
        q = search.casefold().strip()
        rows = [b for b in rows if q in b["title"].casefold() or q in b["author"].casefold() or q in b["category"].casefold()]
    if category and category.casefold() != "all":
        rows = [b for b in rows if b["category"].casefold() == category.casefold()]
    return {"total":len(rows), "sample_catalogue":True, "notice":"Temporary public-domain sample catalogue. VIT library books and access links have not yet been supplied.", "books":rows}

@router.get("/{book_id}")
def get_ebook(book_id: str):
    for book in BOOKS:
        if book["id"] == book_id:
            return book
    raise HTTPException(status_code=404, detail="Book not found")
