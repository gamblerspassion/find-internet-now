#!/usr/bin/env python3
"""Compatibility entrypoint: verify the current Brick12 source/data SEO acceptance."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).with_name('verify-brick12-content-seo.py')),run_name='__main__')
