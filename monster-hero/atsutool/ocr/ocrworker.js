// 学習データの名前だけ差し替えて、本体のworkerを読み込む
self.__f=self.fetch.bind(self);
self.fetch=function(u,o){u=String(u&&u.url||u);if(/jpn\.traineddata(\.gz)?$/.test(u))u=u.replace(/jpn\.traineddata(\.gz)?$/,'jpn_traineddata.wasm');return self.__f(u,o)};
importScripts('worker.min.js');
