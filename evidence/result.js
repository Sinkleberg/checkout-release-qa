window.CHECKOUT_QA = {
  "schema_version": 1,
  "runtime": {
    "browser": "Chromium 160.0.8195.19",
    "node": "v24.22.1",
    "gpu_disabled": true
  },
  "profiles": [
    {
      "id": "desktop-light",
      "name": "Desktop · light",
      "width": 1440,
      "height": 900,
      "theme": "light"
    },
    {
      "id": "desktop-dark",
      "name": "Desktop · dark",
      "width": 1440,
      "height": 900,
      "theme": "dark"
    },
    {
      "id": "mobile-light",
      "name": "Mobile · light",
      "width": 390,
      "height": 844,
      "theme": "light"
    },
    {
      "id": "mobile-dark",
      "name": "Mobile · dark",
      "width": 390,
      "height": 844,
      "theme": "dark"
    }
  ],
  "checks": [
    {
      "id": "keyboard",
      "name": "Keyboard navigation"
    },
    {
      "id": "focus",
      "name": "First invalid field focus"
    },
    {
      "id": "guidance",
      "name": "Programmatic error guidance"
    },
    {
      "id": "quote",
      "name": "Delivery total updates"
    },
    {
      "id": "layout",
      "name": "Action fits viewport"
    },
    {
      "id": "contrast",
      "name": "Text contrast samples"
    },
    {
      "id": "writes",
      "name": "Order and stock effects"
    },
    {
      "id": "roles",
      "name": "Role and ownership checks"
    }
  ],
  "rows": [
    {
      "profile": "desktop-light",
      "release": "before",
      "checks": {
        "layout": {
          "pass": true,
          "observed": {
            "configured_viewport": 1440,
            "viewport": 1440,
            "scroll_width": 1440,
            "action_left": 911,
            "action_right": 1254
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "light",
            "scheme": "light",
            "label_on_card": 14.47,
            "action_label": 6.51
          }
        },
        "quote": {
          "pass": false,
          "observed": {
            "shown": "$61.00",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": false,
          "observed": {
            "focus_after_invalid_submit": "place"
          }
        },
        "guidance": {
          "pass": false,
          "observed": {
            "invalid": null,
            "description_id": null,
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "desktop-dark",
      "release": "before",
      "checks": {
        "layout": {
          "pass": true,
          "observed": {
            "configured_viewport": 1440,
            "viewport": 1440,
            "scroll_width": 1440,
            "action_left": 911,
            "action_right": 1254
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "dark",
            "scheme": "dark",
            "label_on_card": 12.5,
            "action_label": 8.83
          }
        },
        "quote": {
          "pass": false,
          "observed": {
            "shown": "$61.00",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": false,
          "observed": {
            "focus_after_invalid_submit": "place"
          }
        },
        "guidance": {
          "pass": false,
          "observed": {
            "invalid": null,
            "description_id": null,
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "mobile-light",
      "release": "before",
      "checks": {
        "layout": {
          "pass": false,
          "observed": {
            "configured_viewport": 390,
            "viewport": 745,
            "scroll_width": 745,
            "action_left": 453,
            "action_right": 730
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "light",
            "scheme": "light",
            "label_on_card": 14.47,
            "action_label": 6.51
          }
        },
        "quote": {
          "pass": false,
          "observed": {
            "shown": "$61.00",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": false,
          "observed": {
            "focus_after_invalid_submit": "place"
          }
        },
        "guidance": {
          "pass": false,
          "observed": {
            "invalid": null,
            "description_id": null,
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "mobile-dark",
      "release": "before",
      "checks": {
        "layout": {
          "pass": false,
          "observed": {
            "configured_viewport": 390,
            "viewport": 745,
            "scroll_width": 745,
            "action_left": 453,
            "action_right": 730
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "dark",
            "scheme": "dark",
            "label_on_card": 12.5,
            "action_label": 8.83
          }
        },
        "quote": {
          "pass": false,
          "observed": {
            "shown": "$61.00",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": false,
          "observed": {
            "focus_after_invalid_submit": "place"
          }
        },
        "guidance": {
          "pass": false,
          "observed": {
            "invalid": null,
            "description_id": null,
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "desktop-light",
      "release": "fixed",
      "checks": {
        "layout": {
          "pass": true,
          "observed": {
            "configured_viewport": 1440,
            "viewport": 1440,
            "scroll_width": 1440,
            "action_left": 911,
            "action_right": 1254
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "light",
            "scheme": "light",
            "label_on_card": 14.47,
            "action_label": 6.51
          }
        },
        "quote": {
          "pass": true,
          "observed": {
            "shown": "$68.50",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": true,
          "observed": {
            "focus_after_invalid_submit": "email"
          }
        },
        "guidance": {
          "pass": true,
          "observed": {
            "invalid": "true",
            "description_id": "email-error",
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "desktop-dark",
      "release": "fixed",
      "checks": {
        "layout": {
          "pass": true,
          "observed": {
            "configured_viewport": 1440,
            "viewport": 1440,
            "scroll_width": 1440,
            "action_left": 911,
            "action_right": 1254
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "dark",
            "scheme": "dark",
            "label_on_card": 12.5,
            "action_label": 8.83
          }
        },
        "quote": {
          "pass": true,
          "observed": {
            "shown": "$68.50",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": true,
          "observed": {
            "focus_after_invalid_submit": "email"
          }
        },
        "guidance": {
          "pass": true,
          "observed": {
            "invalid": "true",
            "description_id": "email-error",
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "mobile-light",
      "release": "fixed",
      "checks": {
        "layout": {
          "pass": true,
          "observed": {
            "configured_viewport": 390,
            "viewport": 390,
            "scroll_width": 390,
            "action_left": 27,
            "action_right": 364
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "light",
            "scheme": "light",
            "label_on_card": 14.47,
            "action_label": 6.51
          }
        },
        "quote": {
          "pass": true,
          "observed": {
            "shown": "$68.50",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": true,
          "observed": {
            "focus_after_invalid_submit": "email"
          }
        },
        "guidance": {
          "pass": true,
          "observed": {
            "invalid": "true",
            "description_id": "email-error",
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    },
    {
      "profile": "mobile-dark",
      "release": "fixed",
      "checks": {
        "layout": {
          "pass": true,
          "observed": {
            "configured_viewport": 390,
            "viewport": 390,
            "scroll_width": 390,
            "action_left": 27,
            "action_right": 364
          }
        },
        "contrast": {
          "pass": true,
          "observed": {
            "theme": "dark",
            "scheme": "dark",
            "label_on_card": 12.5,
            "action_label": 8.83
          }
        },
        "quote": {
          "pass": true,
          "observed": {
            "shown": "$68.50",
            "fee": "$7.50",
            "expected": "$68.50"
          }
        },
        "focus": {
          "pass": true,
          "observed": {
            "focus_after_invalid_submit": "email"
          }
        },
        "guidance": {
          "pass": true,
          "observed": {
            "invalid": "true",
            "description_id": "email-error",
            "cleared_after_correction": true
          }
        },
        "keyboard": {
          "pass": true,
          "observed": {
            "from_recipient": [
              "email",
              "depot",
              "delivery",
              "place"
            ],
            "after_correction": [
              "depot",
              "delivery",
              "place"
            ]
          }
        },
        "writes": {
          "pass": true,
          "observed": {
            "initial_orders": 0,
            "final_orders": 1,
            "final_total_cents": 6850,
            "units_reserved": 3,
            "replay_status": 200
          }
        },
        "roles": {
          "pass": true,
          "observed": {
            "owner_read": 200,
            "cross_shopper_read": 404,
            "shopper_queue": 403,
            "shopper_dispatch": 403,
            "staff_read": 200,
            "staff_checkout": 403,
            "denied_writes": 0,
            "permitted_dispatch_events": 1
          }
        }
      },
      "external_requests": 0,
      "page_errors": 0
    }
  ],
  "counts": {
    "before": {
      "passed": 18,
      "failed": 14
    },
    "fixed": {
      "passed": 32,
      "failed": 0
    }
  },
  "duration_ms": 2790
};
