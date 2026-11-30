# Behaviour specification

## Interfaces

The system exposes a single question-answering interface.

Input: a natural-language question asking what quantum computers can do.

Output: a natural-language answer describing capabilities of quantum computers.

The interface accepts plain text input and produces plain text output.

## Data model

Question: a string containing the user's inquiry about quantum computer capabilities.

Answer: a string containing the response describing what quantum computers can do.

## Requirements

1. The system shall accept a question asking what quantum computers can do.
2. The system shall return an answer that describes at least one capability of quantum computers.
3. The answer shall be expressed in plain natural language.
4. The system shall not claim to perform computation on a quantum computer unless it actually does.
5. The system shall not fabricate specific quantum algorithms, hardware specifications, or performance figures unless they are sourced from the supplied material.

## Formats

Input format: plain text question.

Output format: plain text answer.

No structured data format is specified.

## Errors

If the input is not a question about quantum computer capabilities, the system shall indicate that it cannot answer the request.

If no answer can be formed from available knowledge, the system shall state that it cannot answer rather than inventing capabilities.

## Test cases

1. Given the question "What can quantum computers do?", the system shall return an answer describing at least one real capability of quantum computers.
2. Given an unrelated question, the system shall indicate that it cannot answer.
3. Given an empty input, the system shall indicate that it cannot answer.
4. The answer shall not contain specific algorithm names, qubit counts, or runtime claims unless those details appear in supplied source material.