import ast
import operator
import numpy as np
import pandas as pd

# Safe operators allowed in expressions
SAFE_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}

# Safe mathematical functions
SAFE_FUNCTIONS = {
    "log": lambda x: np.log(np.maximum(x, 1e-9)),
    "log1p": np.log1p,
    "log10": lambda x: np.log10(np.maximum(x, 1e-9)),
    "exp": np.exp,
    "sqrt": lambda x: np.sqrt(np.maximum(x, 0)),
    "abs": np.abs,
    "round": np.round,
    "ceil": np.ceil,
    "floor": np.floor,
    "sin": np.sin,
    "cos": np.cos,
    "tan": np.tan,
    "clip": lambda x, low, high: np.clip(x, low, high),
}

class SafeExpressionEvaluator(ast.NodeVisitor):
    def __init__(self, df: pd.DataFrame):
        self.df = df

    def evaluate(self, expr_str: str) -> pd.Series:
        cleaned_expr = expr_str.strip()
        if not cleaned_expr:
            raise ValueError("Expression cannot be empty.")
        parsed_ast = ast.parse(cleaned_expr, mode="eval")
        return self.visit(parsed_ast.body)

    def visit_BinOp(self, node):
        left = self.visit(node.left)
        right = self.visit(node.right)
        op_type = type(node.op)
        if op_type not in SAFE_OPERATORS:
            raise ValueError(f"Unsupported binary operator: {op_type.__name__}")
        return SAFE_OPERATORS[op_type](left, right)

    def visit_UnaryOp(self, node):
        operand = self.visit(node.operand)
        op_type = type(node.op)
        if op_type not in SAFE_OPERATORS:
            raise ValueError(f"Unsupported unary operator: {op_type.__name__}")
        return SAFE_OPERATORS[op_type](operand)

    def visit_Constant(self, node):
        if isinstance(node.value, (int, float, bool, str)):
            return node.value
        raise ValueError(f"Unsupported constant literal: {node.value}")

    def visit_Name(self, node):
        col_name = node.id
        if col_name in self.df.columns:
            return self.df[col_name]
        elif col_name in SAFE_FUNCTIONS:
            return SAFE_FUNCTIONS[col_name]
        elif col_name in ("pi", "PI"):
            return np.pi
        elif col_name in ("e", "E"):
            return np.e
        raise ValueError(f"Column or function '{col_name}' was not found in dataset or allowed math library.")

    def visit_Call(self, node):
        if not isinstance(node.func, ast.Name):
            raise ValueError("Only direct mathematical functions like log(x), sqrt(x) are allowed.")
        func_name = node.func.id
        if func_name not in SAFE_FUNCTIONS:
            raise ValueError(f"Function '{func_name}' is not in the safe mathematical whitelist.")
        args = [self.visit(arg) for arg in node.args]
        return SAFE_FUNCTIONS[func_name](*args)

    def generic_visit(self, node):
        raise ValueError(f"Syntax construct '{type(node).__name__}' is restricted for safety reasons.")

def evaluate_safe_expression(df: pd.DataFrame, expression: str) -> pd.Series:
    evaluator = SafeExpressionEvaluator(df)
    res = evaluator.evaluate(expression)
    if isinstance(res, (int, float, bool, str)):
        return pd.Series([res] * len(df), index=df.index)
    return res
