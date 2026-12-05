# Design

## Context

Market already synthesizes zero-listing catalog rows. The low-confidence switch discards these rows together with actual rows that have only one or two observations.

## Goals / Non-Goals

Keep a catalog row for an exact name or matching identifier. Do not treat partial text as an exact match, expose other low-confidence prices, bypass the minimum-listing filter, or fabricate an observed price.

## Decisions

Extract a small pure match function, use it at the confidence check and results label, and reuse the existing clickable row and item art. Retain the selected league, currency, slot, source and modifier checks. Show “No current offers”; historical quotes may still exist.

## Risks / Trade-offs

Identically named catalog variants may remain separate. Use the existing identity key and sorting; do not merge variants by name.
