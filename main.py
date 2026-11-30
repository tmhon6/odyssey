"""Odyssey: one day with Minu and Jinu.

Run on a computer:  python main.py
Build for the web:  pygbag --build .   (see README.md)
"""
import asyncio

from game.engine import Game


async def main():
    game = Game()
    await game.run()


asyncio.run(main())
