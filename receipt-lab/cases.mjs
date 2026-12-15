export const cases = [
  {
    "id": "matched",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "amountMinor": "200"
      }
    }
  },
  {
    "id": "amount-absent",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {}
    }
  },
  {
    "id": "amount-null",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "amountMinor": null
      }
    }
  },
  {
    "id": "mismatch",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "amountMinor": "201"
      }
    }
  },
  {
    "id": "zero-matches",
    "input": {
      "expectedAmountMinor": "0",
      "receipt": {
        "amountMinor": "0"
      }
    }
  },
  {
    "id": "zero-missing",
    "input": {
      "expectedAmountMinor": "0",
      "receipt": {}
    }
  },
  {
    "id": "receipt-absent",
    "input": {
      "expectedAmountMinor": "200"
    }
  },
  {
    "id": "payment-alone",
    "input": {
      "expectedAmountMinor": "200",
      "payment": {
        "amountMinor": "200"
      }
    }
  },
  {
    "id": "receipt-alias",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "capturedAmountMinor": "200"
      }
    }
  },
  {
    "id": "null-uses-receipt-alias",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "amountMinor": null,
        "capturedAmountMinor": "200"
      }
    }
  },
  {
    "id": "payment-fallback",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {},
      "payment": {
        "amountMinor": "200"
      }
    }
  },
  {
    "id": "empty-fallback",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {},
      "payment": {
        "amountMinor": null
      }
    }
  },
  {
    "id": "receipt-precedes-alias",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "amountMinor": "201",
        "capturedAmountMinor": "200"
      }
    }
  },
  {
    "id": "alias-precedes-payment",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "capturedAmountMinor": "201"
      },
      "payment": {
        "amountMinor": "200"
      }
    }
  },
  {
    "id": "large-minor-units",
    "input": {
      "expectedAmountMinor": "9007199254740993",
      "receipt": {
        "amountMinor": "9007199254740993"
      }
    }
  },
  {
    "id": "adjacent-large-amount",
    "input": {
      "expectedAmountMinor": "9007199254740993",
      "receipt": {
        "amountMinor": "9007199254740992"
      }
    }
  },
  {
    "id": "bound-match",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      }
    }
  },
  {
    "id": "bound-zero-alias",
    "input": {
      "expectedAmountMinor": "0",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "transactionId": "cap-A",
        "currency": "USD",
        "capturedAmountMinor": "0"
      }
    }
  },
  {
    "id": "receipt-wrong-transaction",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-B",
        "currency": "USD"
      }
    }
  },
  {
    "id": "receipt-wrong-currency",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "EUR"
      }
    }
  },
  {
    "id": "receipt-both-wrong",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-B",
        "currency": "EUR"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      }
    }
  },
  {
    "id": "bound-fallback",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      }
    }
  },
  {
    "id": "fallback-wrong-transaction",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-B",
        "currency": "USD"
      }
    }
  },
  {
    "id": "fallback-wrong-currency",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "EUR"
      }
    }
  },
  {
    "id": "extra-payment-wrong-transaction",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-B",
        "currency": "USD"
      }
    }
  },
  {
    "id": "extra-payment-wrong-currency",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "EUR"
      }
    }
  },
  {
    "id": "receipt-missing-transaction",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      }
    }
  },
  {
    "id": "receipt-missing-currency",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A"
      }
    }
  },
  {
    "id": "payment-missing-identity",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      },
      "payment": {
        "amountMinor": "200"
      }
    }
  },
  {
    "id": "missing-expected-transaction",
    "input": {
      "expectedAmountMinor": "200",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-A",
        "currency": "USD"
      }
    }
  },
  {
    "id": "opaque-id-case",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-a",
        "currency": "USD"
      }
    }
  },
  {
    "id": "both-records-disagree",
    "input": {
      "expectedAmountMinor": "200",
      "expectedTransactionId": "cap-A",
      "receipt": {
        "amountMinor": "200",
        "transactionId": "cap-B",
        "currency": "EUR"
      },
      "payment": {
        "amountMinor": "200",
        "transactionId": "cap-C",
        "currency": "JPY"
      }
    }
  },
  {
    "id": "fresh-and-normal-retry",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1099,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "another-operation",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "other",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "max-age-inclusive",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1100,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1101,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "expired-before-duplicate",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "other",
          "nowMs": 1101,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "expired-first-presentation",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1101,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "future-then-issued",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 999,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1000,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "same-key-different-receipt",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1050,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r2",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "other",
          "nowMs": 1060,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r2",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "retry-changed-amount",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "201",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "201",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "retry-rebound-transaction",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-2",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-2",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "retry-redated-evidence",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1060
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1101,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "validation-failure-does-not-reserve",
    "input": {
      "attempts": [
        {
          "operationId": "other",
          "nowMs": 1010,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "201",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "payment-reuse-is-atomic",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "other",
          "nowMs": 1070,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r2",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "other",
          "nowMs": 1080,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r2",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "expired-extra-payment",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 939
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "fallback-retry-and-reuse",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1050,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "other",
          "nowMs": 1060,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "stale-fallback",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1100,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "p1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 999
            }
          }
        }
      ]
    }
  },
  {
    "id": "missing-id",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": " ",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "missing-time",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200"
            }
          }
        }
      ]
    }
  },
  {
    "id": "repeated-id-in-one-claim",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            },
            "payment": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "invalid-age-window",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": -1,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1040,
          "maxAgeMs": 100,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  },
  {
    "id": "zero-age-window",
    "input": {
      "attempts": [
        {
          "operationId": "original",
          "nowMs": 1000,
          "maxAgeMs": 0,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        },
        {
          "operationId": "original",
          "nowMs": 1001,
          "maxAgeMs": 0,
          "capture": {
            "expectedTransactionId": "cap-1",
            "expectedAmountMinor": "200",
            "receipt": {
              "evidenceId": "r1",
              "transactionId": "cap-1",
              "currency": "USD",
              "amountMinor": "200",
              "issuedAtMs": 1000
            }
          }
        }
      ]
    }
  }
];
