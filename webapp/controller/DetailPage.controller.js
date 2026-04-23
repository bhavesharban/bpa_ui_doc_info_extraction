sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator"
], (Controller, JSONModel, BusyIndicator) => {
    "use strict";
    var that, DocId, PropModel, context;

    return Controller.extend("com.ibs.docinfoextraction.controller.DetailPage", {
        onInit() {
            that = this;
            context = this;

            PropModel = this.getOwnerComponent().getModel("PropertyModel");
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.getRoute("DetailPage").attachPatternMatched(this._onRouteMatched, this);
        },
        _onRouteMatched : function(oEvent){

            var NavFlag = PropModel.getProperty("/NavFlag")

            that.getView().byId("pdfViewer").setVisible(false);

            if(NavFlag === true){
            DocId = oEvent.getParameters().arguments.docId;

            that.fetchDocumentDetail();
            
            that.getView().getModel("appView").setProperty("/layout", "TwoColumnsMidExpanded");
            } else {
                var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("RouteMasterPage");
            }
        },

        toggleFullScreen: function () {
  
            var bFullScreen = this.getView().getModel("appView").getProperty("/actionButtonsInfo/midColumn/fullScreen");
            this.getView().getModel("appView").setProperty("/actionButtonsInfo/midColumn/fullScreen", !bFullScreen);
            if (!bFullScreen) {
              this.getView().getModel("appView").setProperty("/previousLayout", this.getView().getModel("appView").getProperty("/layout"));
              this.getView().getModel("appView").setProperty("/layout", "MidColumnFullScreen");
            } else {
              this.getView().getModel("appView").setProperty("/layout", this.getView().getModel("appView").getProperty("/previousLayout"));
            }
          },
    
          onCloseDetailPress: function () {

            PropModel.setProperty("/NavFlag", false);
    
            this.getView().getModel("appView").setProperty("/layout", "OneColumn");
            var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            oRouter.navTo("RouteMasterPage");
          },

        fetchDocumentDetail : function(){
            BusyIndicator.show(0)

            var LineItem = { results : []}, Object = {};
            var itemDetails = null
            var oHeaderDetails = {}

            var url = that._getRuntimeBaseURL()+ "/odata/v4/po-invoice/showDocument(id=" + DocId +")";
            $.ajax({
                url: url,
                type: 'GET',
                contentType: 'application/json',
                success: function (oData, response) {
                  debugger
                  BusyIndicator.hide();

                  var headerDetails = oData.value[0].extraction.headerFields;

                  for(var k = 0; k < headerDetails.length; k++){

                    oHeaderDetails[headerDetails[k].name] = headerDetails[k].value; 

                  }

                  var oHeaderModel = new JSONModel();
                  oHeaderModel.setData(oHeaderDetails);
                  that.getView().setModel(oHeaderModel, "HeaderDetails");
                  

                  for(var i = 0; i < oData.value[0].extraction.lineItems.length; i++){
                    for(var j = 0; j < oData.value[0].extraction.lineItems[i].length; j++){

                        itemDetails = oData.value[0].extraction.lineItems[i][j]
                
                        Object[itemDetails.name] = itemDetails.value

                    }
                    LineItem.results.push(Object);
                  }

                  var LineItemModel = new JSONModel(LineItem);
                  that.getView().setModel(LineItemModel, "headerLineItems")
                  that.getView().byId("tablerowvisible").setVisibleRowCount(LineItem.results.length);
                },
                error: function (error) {
                  BusyIndicator.hide();
                  var oXMLMsg, oXML;
                  if (context.isValidJsonString(error.responseText)) {
                    oXML = JSON.parse(error.responseText);
                    oXMLMsg = oXML.error["message"];
                  } else {
                    oXMLMsg = error.responseText;
                  }
                  MessageBox.error(oXMLMsg);
                }
              });

        },
        _getRuntimeBaseURL: function () {
            var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
            var appPath = appId.replaceAll(".", "/");
            var appModulePath = jQuery.sap.getModulePath(appPath);
  
            return appModulePath;
          },
          onGeneratePDFPress: function () {
         
            BusyIndicator.show(0);
            // var oFileId = that.getOwnerComponent().getModel("headerLineItems").getData().value[0].FILE_ID;
            context.byId("tablerowvisible").setVisible(true);
            var sEntity = "/ATTACHMENT";
            var oFilters = [];
            // oFilters.push(new sap.ui.model.Filter("FILE_ID", sap.ui.model.FilterOperator.EQ, oFileId));
            // var pdf = this.getOwnerComponent().getModel().bindList(sEntity, undefined, [], oFilters);
    
            // pdf.requestContexts().then((odata) => {
            //   var data = [];
            //   odata.forEach(element => {
            //     data.push(element.getObject());
    
            //   });
              
    
              jQuery.sap.addUrlWhitelist("blob");
              var myJSONModel2 = new JSONModel({
                Source: that._getRuntimeBaseURL() + "/odata/v4/po-invoice/IvenDocExtAttachment('"+ DocId +"')/FILE_CONTENT",
                Title: "",
                Height: "800px"
              });
              context.getView().setModel(myJSONModel2, "atfile");
              context.getView().byId("pdfViewer").setVisible(true);
              context.getView().byId("onclose").setVisible(true);
              BusyIndicator.hide();
            // });
            
          },
          b64toBlob: function (b64Data, contentType) {
            contentType = contentType || '';
            var byteCharacters = atob(b64Data);
            var byteArrays = [];
            var sliceSize = 512; // Define slice size here
            for (var offset = 0; offset < byteCharacters.length; offset += sliceSize) {
              var slice = byteCharacters.slice(offset, offset + sliceSize);
              var byteNumbers = new Array(slice.length);
              for (var i = 0; i < slice.length; i++) {
                byteNumbers[i] = slice.charCodeAt(i);
              }
              var byteArray = new Uint8Array(byteNumbers);
              byteArrays.push(byteArray);
            }
            var blob = new Blob(byteArrays, {
              type: contentType
            });
            return blob;
          },
          OnClosePdf: function () {
            context.getView().byId("pdfViewer").setVisible(false);
            context.getView().byId("onclose").setVisible(false);
          },
  

          getDocument : function(){
            var url = that._getRuntimeBaseURL()+ "/odata/v4/po-invoice/getDownloadedDocument(id=" + DocId +")";
            $.ajax({
                url: url,
                type: 'GET',
                contentType: 'application/json',
                success: function (oData, response) {
                  debugger
                  BusyIndicator.hide();

                  const blob = new Blob([oData.value[0]], { type: 'application/pdf' })
                  var sBlobURL = URL.createObjectURL(blob);
                },
                error: function (error) {
                  BusyIndicator.hide();
                  var oXMLMsg, oXML;
                  if (context.isValidJsonString(error.responseText)) {
                    oXML = JSON.parse(error.responseText);
                    oXMLMsg = oXML.error["message"];
                  } else {
                    oXMLMsg = error.responseText;
                  }
                  MessageBox.error(oXMLMsg);
                }
              });
          }


    });
});