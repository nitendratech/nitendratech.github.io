---
title: "Arithmetic Operators in Bash"
description: "The operators available in Bash scripts — arithmetic, assignment, bitwise, logical, and relational operators — with their descriptions and examples of arithmetic operations in the shell."
pubDate: 2021-01-17
author: "nitendratech"
updatedDate: 2026-12-08
category: "Core Tech & Programming"
subcategory: "Shell Scripting"
tags: ["bash", "programming", "tutorials"]
image: "/images/featured/arithmetic-operators-bash.jpg"
imageAlt: "Arithmetic Operators in Bash"
---

[Bash](/blog/bash-script/) scripts spend much of their time moving files, calling other programs, and checking exit codes, but they also need basic math. Counters, retry limits, batch sizes, date offsets, file-size thresholds, and loop indexes all depend on arithmetic. Bash provides a built-in integer arithmetic facility, so a script does not need to call an external calculator for simple operations.

## Arithmetic Expansion

The modern way to evaluate an arithmetic expression in Bash is arithmetic expansion, written with a dollar sign followed by double parentheses. Bash evaluates the expression inside the parentheses and substitutes the result into the command line. An older form that wrapped the expression in square brackets is deprecated, and new scripts should not use it. The double-parenthesis form is clearer, it matches the arithmetic command described below, and it avoids confusion with test expressions and glob patterns.

```bash
total=$((10 + 5))
echo "$total"          # 15

count=4
batch_size=250
rows=$((count * batch_size))
echo "$rows"           # 1000
```

Bash arithmetic operates on signed integers. The GNU Bash manual states that evaluation uses fixed-width integers with no check for overflow, although division by zero is trapped and reported as an error. In practice, this means Bash is suitable for counters and offsets, but it is the wrong tool for money, ratios, or any calculation that needs decimal places. Scripts that need floating-point math should delegate to a tool designed for it, such as awk or Python, rather than approximating with scaled integers and hoping the rounding stays acceptable.

## Arithmetic Operators

The core arithmetic operators cover the operations most scripts need. Addition, subtraction, and multiplication behave as expected. Division truncates toward zero because the result must remain an integer, so dividing seven by two yields three, not three point five. The modulo operator returns the remainder of a division, which scripts commonly use to test whether a number is even, to cycle through a fixed set of workers, or to trigger an action every N iterations. Exponentiation raises a number to a power, which is occasionally useful for computing buffer sizes or backoff intervals.

| Operator | Description |
| --- | --- |
| `+` | Addition |
| `-` | Subtraction |
| `*` | Multiplication |
| `/` | Division, truncated to an integer |
| `%` | Modulo, the remainder of a division |
| `**` | Exponentiation |

```bash
echo $((5 + 5))        # 10
echo $((10 - 3))       # 7
echo $((10 * 3))       # 30
echo $((10 / 5))       # 2
echo $((7 / 2))        # 3, truncated
echo $((10 % 3))       # 1
echo $((2 ** 10))      # 1024
echo $(((2 + 3) * 4))  # 20
```

## Assignment Operators

The plain assignment operator stores a value in a [variable](/blog/bash-variables/). Compound assignment operators combine an arithmetic operation with assignment, so a script can increment a counter or accumulate a total without repeating the variable name on both sides of the equals sign. These operators only work inside an arithmetic context, such as arithmetic expansion or the double-parenthesis arithmetic command. Outside that context, Bash treats the same characters as ordinary text.

| Operator | Description |
| --- | --- |
| `=` | Assign a value |
| `+=` | Add and assign |
| `-=` | Subtract and assign |
| `*=` | Multiply and assign |
| `/=` | Divide and assign |
| `%=` | Modulo and assign |

```bash
processed=0
for file in incoming/*.csv; do
  # process "$file" here
  ((processed += 1))
done
echo "Processed $processed files"

retries=3
((retries--))
echo "$retries"        # 2
```

One pitfall deserves a warning. The arithmetic command returns an exit status of one when the expression evaluates to zero. Under `set -e`, a post-increment that starts from zero therefore terminates the script, because the expression returns the old value of zero even though the increment succeeded. This failure surprises many engineers the first time a counting loop exits silently. Using compound assignment, or appending a harmless fallback, avoids the trap.

## Bitwise Operators

Bitwise operators work on the individual bits of an integer rather than on its numeric value as a whole. Shell scripts use them less often than arithmetic operators, but they appear in permission calculations, flag handling, and compact status encoding. The shift operators move bits left or right, which corresponds to multiplying or dividing by powers of two. The AND, OR, and XOR operators combine bit patterns, and the NOT operator inverts every bit.

| Operator | Description |
| --- | --- |
| `<<` | Bitwise left shift |
| `>>` | Bitwise right shift |
| `&` | Bitwise AND |
| `\|` | Bitwise OR |
| `^` | Bitwise XOR |
| `~` | Bitwise NOT |
| `<<=` | Left shift and assign |
| `>>=` | Right shift and assign |
| `&=` | Bitwise AND and assign |
| `\|=` | Bitwise OR and assign |
| `^=` | Bitwise XOR and assign |

```bash
READ=4
WRITE=2
EXECUTE=1
mode=$((READ | WRITE))
echo "$mode"           # 6

flags=5                # binary 101
if ((flags & EXECUTE)); then
  echo "execute bit is set"
fi
```

## Logical Operators

Logical operators combine conditions. Inside arithmetic contexts and the double-bracket conditional expression, Bash uses the familiar double-ampersand for AND, double-pipe for OR, and exclamation mark for NOT. Evaluation short-circuits, so the right-hand side runs only when the left-hand side does not already decide the outcome. Short-circuiting matters when the second test depends on the first, for example when a script checks that a variable is set before comparing its numeric value.

| Operator | Description |
| --- | --- |
| `!` | Logical NOT |
| `&&` | Logical AND |
| `\|\|` | Logical OR |

```bash
rows=1200
errors=0
if ((rows > 0 && errors == 0)); then
  echo "batch is clean"
fi
```

## Relational Operators

Relational operators compare two operands and produce a true or false result. Bash offers two families. Inside arithmetic contexts, comparisons use the C-style symbols. Inside the single-bracket test command, integer comparisons use dash-prefixed letter codes, because the symbols would be interpreted as redirection or string comparison operators in that context. The two families mean the same thing, and choosing the family that matches the surrounding syntax keeps scripts correct.

| Arithmetic form | Test form | Meaning |
| --- | --- | --- |
| `==` | `-eq` | Equal |
| `!=` | `-ne` | Not equal |
| `<` | `-lt` | Less than |
| `<=` | `-le` | Less than or equal |
| `>` | `-gt` | Greater than |
| `>=` | `-ge` | Greater than or equal |

String comparisons follow different rules. Inside double brackets, the equality operator compares strings, and the less-than and greater-than operators compare strings lexicographically according to the current locale. Quoting variables in string comparisons prevents word splitting and empty-variable errors, so a comparison still behaves predictably when a value is empty or contains spaces. For checking whether a string is empty or non-empty, the test command provides dedicated operators.

```bash
name1="nitendratech"
name2="nitendratech"

if [[ "$name1" == "$name2" ]]; then
  echo "names match"
fi

if [[ -z "$name1" ]]; then
  echo "name is empty"
fi

count=42
if [ "$count" -gt 10 ]; then
  echo "count exceeds threshold"
fi
```

A subtle trap appears when a variable that should hold a number contains text, an empty string, or a value with a leading zero. In arithmetic contexts, Bash interprets a leading zero as octal notation, so a value such as 08 raises an error because eight is not a valid octal digit. Date and time fields padded with zeros trigger this bug regularly. Forcing base ten with the `10#` prefix inside the arithmetic expression makes the interpretation explicit and safe.

```bash
month="08"
echo $((10#$month + 1))   # 9
```

## Common Pitfalls

- Using the deprecated square-bracket arithmetic form in new code instead of double parentheses.
- Expecting decimal results from integer division, then losing the remainder without noticing.
- Letting a post-increment from zero terminate a script that runs under `set -e`.
- Comparing numbers as strings, which makes lexicographic ordering disagree with numeric ordering.
- Feeding zero-padded values into arithmetic without forcing base ten, which triggers octal interpretation.
- Leaving variables unquoted in string comparisons, which breaks when a value is empty or contains spaces.
- Dividing by a variable that can be zero, which Bash reports as an error and which aborts the surrounding command.

## Related Reading

- [Bash Control Characters](/blog/bash-control-characters/) — Common Bash control characters and separators explained — pipes, logical operators, variable and argument symbols, wildcards, quotes, and…
- [Scala Case Classes And Pattern Matching](/blog/scala-case-classes-pattern-matching/) — What Scala case classes are and their key properties, and how pattern matching works in Scala — with match examples for colors, arithmetic…
- [Bash Scripts Interview Questions](/blog/bash-interview-questions/) — Bash scripting interview questions and answers covering essential commands, processes, exit codes, the Vi editor, arrays, permissions, loops,…
- [Data Types and Variables in R](/blog/data-types-variables-r/) — An introduction to data types and variables in R, covering numeric, character, factor, and logical types, data structures, vectors, variable…

## Key Takeaways

- Bash arithmetic works on signed integers, and division truncates toward zero.
- Arithmetic expansion with double parentheses is the modern form; the square-bracket form is deprecated.
- Compound assignment and increment operators belong inside arithmetic contexts, and a zero result interacts dangerously with `set -e`.
- Bitwise operators manipulate individual bits and suit flags and permission masks.
- Numeric comparisons use C-style symbols in arithmetic contexts and letter codes in the single-bracket test command.
- Quote variables in string comparisons, force base ten for zero-padded values, and delegate decimal math to a suitable tool.

## Resources

- GNU Bash Manual, Shell Arithmetic — https://www.gnu.org/software/bash/manual/html_node/Shell-Arithmetic.html
- GNU Bash Manual, Bash Conditional Expressions — https://www.gnu.org/software/bash/manual/html_node/Bash-Conditional-Expressions.html
- GNU Bash Manual, Arithmetic Expansion — https://www.gnu.org/software/bash/manual/html_node/Arithmetic-Expansion.html
- ShellCheck — https://www.shellcheck.net/
