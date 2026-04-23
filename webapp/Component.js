sap.ui.define([
    "sap/ui/core/UIComponent",
    "com/ibs/docinfoextraction/model/models"
], (UIComponent, models) => {
    "use strict";

    return UIComponent.extend("com.ibs.docinfoextraction.Component", {
        metadata: {
            manifest: "json",
            interfaces: [
                "sap.ui.core.IAsyncContentCreation"
            ]
        },

        init() {
            // call the base component's init function
            UIComponent.prototype.init.apply(this, arguments);

            // set the device model
            this.setModel(models.createDeviceModel(), "device");

            this.setModel(models.createPropertyModel(), "PropertyModel");

            // enable routing
            this.getRouter().initialize();
        }
    });
});