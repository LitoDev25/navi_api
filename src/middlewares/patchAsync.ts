import express from "express";

export function patchAsync() {
  const proto = express.Router.prototype as any;

  const methods = ["get", "post", "put", "delete", "patch", "all"];

  methods.forEach((method) => {
    const original = proto[method];

    proto[method] = function (...args: any[]) {
      const handlers = args.map((h: any) => {
        if (typeof h !== "function") return h;

        return function (req: any, res: any, next: any) {
          try {
            const maybePromise = h(req, res, next);

            if (maybePromise && maybePromise instanceof Promise) {
              maybePromise.catch(next);
            }
          } catch (err) {
            next(err);
          }
        };
      });

      return original.apply(this, handlers);
    };
  });
}
